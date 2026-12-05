import type {
  IAutoMovieMesh,
  IAutoMovieMeshTarget,
  IAutoMoviePlanarPoint,
  IAutoMoviePlanarRegion,
  IAutoMoviePlanarRegionExtrusion,
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineGeometry } from "./AutoMovieEngineGeometry";
import { AutoMovieEnginePlanarArea } from "./AutoMovieEnginePlanarArea";
import { AutoMovieEnginePlanarEpsilon } from "./AutoMovieEnginePlanarEpsilon";
import { positive } from "../internal/geometry-admission/positive";
import { triangulateRegion } from "../internal/planar-region/triangulateRegion";

/*
 * The top and bottom caps: outward normal sign and the Z side it sits on.
 */
const CAPS: ReadonlyArray<readonly [outward: 1 | -1, side: 1 | -1]> = [
  [1, 1],
  [-1, -1],
];

/** Admit, triangulate and build geometry for a planar region with voids. */
export namespace AutoMovieEnginePlanarRegion {
  /**
   * Return the first region diagnostic when rings lack a usable interior. The
   * outer contour is checked first, followed by each hole, all pairs of
   * contours, then hole containment. Relations use an absolute 1e-12 m or
   * square-metre tolerance as appropriate. The input stays unchanged.
   *
   * @param region Borrowed XY metre contours in either winding.
   * @param label Region name in diagnostics, which defaults to `polygon`.
   * @returns The first ring or containment diagnostic, or null if admitted.
   */
  export function failure(
    region: IAutoMoviePlanarRegion,
    label: string = "polygon",
  ): string | null {
    const holes: ReadonlyArray<readonly IAutoMoviePlanarPoint[]> =
      region.holes ?? [];
    const labels: string[] = [
      `${label} outer ring`,
      ...holes.map(
        (_hole: readonly IAutoMoviePlanarPoint[], index: number): string =>
          `${label} hole[${index}]`,
      ),
    ];
    const loops: ReadonlyArray<readonly IAutoMoviePlanarPoint[]> = [
      region.outer,
      ...holes,
    ];
    for (let index: number = 0; index < loops.length; ++index) {
      const failure: string | null = ringFailure(loops[index]!, labels[index]!);
      if (failure !== null) return failure;
    }
    for (let left: number = 0; left + 1 < loops.length; ++left)
      for (let right: number = left + 1; right < loops.length; ++right) {
        const one: readonly IAutoMoviePlanarPoint[] = loops[left]!;
        const other: readonly IAutoMoviePlanarPoint[] = loops[right]!;
        for (let a: number = 0; a < one.length; ++a)
          for (let b: number = 0; b < other.length; ++b)
            if (
              AutoMovieEngineGeometry.planarSegmentsMeet(
                one[a]!,
                one[(a + 1) % one.length]!,
                other[b]!,
                other[(b + 1) % other.length]!,
              )
            )
              return `${labels[left]} and ${labels[right]} touch or cross at edge ${a} and edge ${b}`;
      }
    for (let hole: number = 1; hole < loops.length; ++hole) {
      const probe: IAutoMoviePlanarPoint = loops[hole]![0]!;
      if (AutoMovieEngineGeometry.pointInPlanarRing(probe, loops[0]!) === false)
        return `${labels[hole]} must lie inside ${labels[0]}`;
      for (let other: number = 1; other < loops.length; ++other)
        if (other !== hole && AutoMovieEngineGeometry.pointInPlanarRing(probe, loops[other]!))
          return `${labels[hole]} must lie outside ${labels[other]}`;
    }
    return null;
  }

  /**
   * Triangulate a simple, possibly concave outer contour and its holes. The
   * copied outer ring is wound counter-clockwise and holes clockwise.
   * Counter-clockwise output triangles face +Z. The original outer-then-hole
   * point identities survive winding changes in `sourceIndices`.
   *
   * @param region Borrowed XY metre contours. Omitted holes mean none.
   * @param label Region name in diagnostics, which defaults to `polygon`.
   * @returns The copied canonical contours and their triangle indices.
   * @throws Error with the first admission diagnostic or when no numerical hole
   *   bridge or ear can be found.
   */
  export function triangulate(
    region: IAutoMoviePlanarRegion,
    label: string = "polygon",
  ): IAutoMovieRegionTriangulation {
    return triangulateRegion(region.outer, region.holes ?? [], label);
  }

  /**
   * Build one open face with holes at local Z = 0. Each triangle and normal
   * faces +Z and the texture coordinates use the authored XY metres.
   *
   * @param region The visible region and optional cutouts in XY metres.
   * @returns A single-sided mesh with new buffers and no skin.
   * @throws Error when the region cannot be triangulated.
   */
  export function buildFace(props: IAutoMoviePlanarRegion): IAutoMovieMesh {
    const region: IAutoMovieRegionTriangulation = triangulateRegion(
      props.outer,
      props.holes ?? [],
      "polygon",
    );
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    for (const point of region.points) {
      positions.push(point.x, point.y, 0);
      normals.push(0, 0, 1);
      uvs.push(point.x, point.y);
    }
    return {
      positions,
      normals,
      uvs,
      indices: region.triangles,
      skin: null,
    };
  }

  /**
   * Extrude a region and its holes into a closed prism whose volume is the
   * region area times the depth. Each side has a flat normal. Cap texture
   * coordinates use XY metres with V mirrored on the bottom cap. Side
   * coordinates use ring arc length and local Z in metres.
   *
   * @param input Region contours and positive depth in metres. The caps lie at
   *   local Z = ±depth/2.
   * @returns A closed mesh with new buffers and no skin.
   * @throws Error for an invalid depth or a region that cannot be triangulated.
   */
  export function extrude(
    input: IAutoMoviePlanarRegionExtrusion,
  ): IAutoMovieMesh {
    positive(input.depth, "polygon extrusion depth");
    const plan: IAutoMovieRegionTriangulation = triangulateRegion(
      input.outer,
      input.holes ?? [],
      "polygon",
    );
    const half: number = input.depth / 2;
    const target: IAutoMovieMeshTarget = AutoMovieEngineGeometry.emptyMeshTarget();
    for (const [outward, cap] of CAPS) {
      const base: number = target.positions.length / 3;
      const z: number = cap * half;
      for (const point of plan.points) {
        target.positions.push(point.x, point.y, z);
        target.normals.push(0, 0, outward);
        target.uvs.push(point.x, point.y * outward);
      }
      for (let at: number = 0; at < plan.triangles.length; at += 3)
        target.indices.push(
          base + plan.triangles[at]!,
          base + plan.triangles[at + (outward === 1 ? 1 : 2)]!,
          base + plan.triangles[at + (outward === 1 ? 2 : 1)]!,
        );
    }
    for (const span of plan.rings) {
      let along: number = 0;
      for (let step: number = 0; step < span.count; ++step) {
        const from: IAutoMovieProfilePoint = plan.points[span.start + step]!;
        const to: IAutoMovieProfilePoint =
          plan.points[span.start + ((step + 1) % span.count)]!;
        const length: number = Math.hypot(to.x - from.x, to.y - from.y);
        const normal: IAutoMovieVector3 = {
          x: (to.y - from.y) / length,
          y: (from.x - to.x) / length,
          z: 0,
        };
        const base: number = target.positions.length / 3;
        const corners: ReadonlyArray<
          readonly [IAutoMovieProfilePoint, number, number]
        > = [
          [from, half, along],
          [from, -half, along],
          [to, -half, along + length],
          [to, half, along + length],
        ];
        for (const [point, z, u] of corners) {
          target.positions.push(point.x, point.y, z);
          target.normals.push(normal.x, normal.y, normal.z);
          target.uvs.push(u, z);
        }
        target.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
        along += length;
      }
    }
    return { ...target, skin: null };
  }
}

/*
 * The first defect inside one ring, before relations to other rings matter.
 */
function ringFailure(
  ring: readonly IAutoMoviePlanarPoint[],
  label: string,
): string | null {
  if (ring.length < 3) return `${label} needs at least three points`;

  const size: number = ring.length;
  for (let index: number = 0; index < size; ++index) {
    const point: IAutoMoviePlanarPoint = ring[index]!;
    const next: IAutoMoviePlanarPoint = ring[(index + 1) % size]!;
    if (
      Math.hypot(next.x - point.x, next.y - point.y) <=
      AutoMovieEnginePlanarEpsilon
    )
      return `${label}[${index}] repeats the point beside it`;
  }
  // Preserve the established procedural diagnostic order: an area-free ring
  // is rejected before topology is classified. A nonzero-area self-crossing
  // ring still reaches the explicit crossing diagnosis below.
  if (Math.abs(AutoMovieEnginePlanarArea.measure(ring)) <= AutoMovieEnginePlanarEpsilon)
    return `${label} encloses no area`;
  for (let index: number = 0; index < size; ++index) {
    const previous: IAutoMoviePlanarPoint = ring[(index + size - 1) % size]!;
    const point: IAutoMoviePlanarPoint = ring[index]!;
    const next: IAutoMoviePlanarPoint = ring[(index + 1) % size]!;
    if (
      Math.abs(AutoMovieEngineGeometry.planarCross(previous, point, next)) <=
        AutoMovieEnginePlanarEpsilon &&
      (point.x - previous.x) * (next.x - point.x) +
        (point.y - previous.y) * (next.y - point.y) <
        0
    )
      return `${label}[${index}] doubles back along its own edge`;
  }
  return ringCrossingFailure(ring, label);
}

/*
 * First meeting of two non-neighbouring edges in one ring.
 */
function ringCrossingFailure(
  ring: readonly IAutoMoviePlanarPoint[],
  label: string,
): string | null {
  for (let left: number = 0; left < ring.length; ++left)
    for (let right: number = left + 1; right < ring.length; ++right)
      if (
        neighbouringEdges(ring.length, left, right) === false &&
        AutoMovieEngineGeometry.planarSegmentsMeet(
          ring[left]!,
          ring[(left + 1) % ring.length]!,
          ring[right]!,
          ring[(right + 1) % ring.length]!,
        )
      )
        return `${label} crosses itself between edge ${left} and edge ${right}`;
  return null;
}

/*
 * Are two edges of the same ring the pair that share a corner?
 */
function neighbouringEdges(size: number, left: number, right: number): boolean {
  return (left + 1) % size === right || (right + 1) % size === left;
}
