import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieGeometryError,
  IAutoMovieHeightRule,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";
import type { IGroundDrawing } from "../graded-ground/IGroundDrawing";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { weldDistance } from "../mesh-topology/weldDistance";
import { tessellateSurface } from "../primitive-meshing/tessellateSurface";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/**
 * Draw a ground in triangles, in world metres.
 *
 * Below each edge of the rim a wall falls straight down. A side of a triangle may go on beyond the end
 * of an edge, and then only the part along the edge has a wall. The walls end below the lowest place of
 * the face by the width of the ground. A ground of a stated depth ends there in an underside like its
 * face, and one of depth 0 is its face alone.
 *
 * Between the triangles and the rule there is a height that is told. In a cell of a height grid the rule
 * less the triangles has no greatest value inside, because it bends up along one diagonal and down along
 * the other. So it is greatest on an edge, by a quarter of the difference between the sums of opposite
 * corners. A graded rule states its own.
 *
 * Where the rule does not reach over the whole boundary the part that it covers is drawn, and that is told.
 *
 * @returns `null` when the rule gives no face at all.
 */
export function listGroundCorners(
  { rule, boundary, holes, depth }: IAutoMovieEnvironmentGroundGeometry, tell: (
    finding: IAutoMovieGeometryError,
  ) => void,
): IGroundCorners | null {
  const drawing: IGroundDrawing | undefined = rule.kind === "graded"
    ? prepareGroundTriangles(rule)
    : undefined;
  const drawn = tessellateSurface(
    {
      id: "ground",
      kind: "ground",
      polygon: lay(boundary),
      holes: holes.map(lay),
      height: rule,
    },
    drawing,
  );
  if (!drawn.success) for (const error of drawn.errors)
    tell({ ...error, path: error.path.replace("$input.height", "$input.ground.rule").replace("$input.polygon", "$input.ground.boundary") });
  if (drawn.value === null) return null;
  const { positions, indices }: IAutoMovieTessellation = drawn.value;
  const corners: number[] = [];
  let area: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const [a, b, c]: readonly [number, number, number] = [
      3 * indices[at]!,
      3 * indices[at + 1]!,
      3 * indices[at + 2]!,
    ];
    // Twice the area over the plan, above 0 when the triangle looks up.
    const up: number =
      (positions[b +
        2]! -
        positions[a +
        2]!) * (positions[c]! -
        positions[a]!) -
        (positions[b]! -
        positions[a]!) * (positions[c +
        2]! -
        positions[a +
        2]!);
    if (up === 0) continue;
    area += Math.abs(up) / 2;
    for (const corner of up > 0 ? [a, b, c] : [a, c, b])
      corners.push(positions[corner]!, positions[corner + 1]!, positions[corner + 2]!);
  }
  if (corners.length === 0) return null;
  let [low, size]: [number, number] = [Infinity, 0];
  const [least, most]: readonly [[number, number], [number, number]] = [
    [Infinity, Infinity],
    [-Infinity, -Infinity],
  ];
  for (let at: number = 0; at < corners.length; at += 3) {
    low = Math.min(low, corners[at + 1]!);
    for (const axis of [0, 1] as const) {
      const value: number = corners[at + 2 * axis]!;
      size = Math.max(size, Math.abs(value));
      least[axis] = Math.min(least[axis], value);
      most[axis] = Math.max(most[axis], value);
    }
  }
  const missing: number = areaOf(boundary) -
    holes.reduce((sum, hole) => sum + areaOf(hole), 0) -
    area;
  if (missing > roundingBound(corners.length, size * size))
    tell(missGeometry("surface", `The height rule gives no face over ${missing} square metres of the boundary. The ground is read without them.`, {
      path: "$input.ground.boundary", value: missing, expected: "A height rule that covers the whole boundary", fix: "Give a boundary that lies within the extent of the rule.",
    }));

  const spread: number = riseOf(rule);
  const seeds: Float64Array = Float64Array.from(corners.slice(0, 3));
  if (depth !== undefined && depth <= 0)
    return { corners: Float64Array.from(corners), holds: "nothing", seeds, floor: null, spread };
  const floor: number = low - Math.max(most[0] - least[0], most[1] - least[1]);
  const foot = (y: number): number => depth === undefined ? floor : y - depth;
  const rims: readonly (readonly [IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentPlanPoint])[] =
    [boundary, ...holes].flatMap((ring) =>
      ring.map(
        (from, corner) => [from, ring[(corner + 1) % ring.length]!] as const,
      ),
    );
  const face: number = corners.length;
  for (let triangle: number = 0; triangle < face; triangle += 9)
    for (let side: number = 0; side < 3; ++side) {
      const from: number = triangle +
        3 * side, to: number = triangle +
        3 * ((side +
        1) %
        3);
      for (const rim of rims) {
        const shares: readonly [number, number] | null = along(from, to, rim);
        if (shares === null) continue;
        const [px, py, pz]: readonly [number, number, number] = between(
          from,
          to,
          shares[0],
        );
        const [qx, qy, qz]: readonly [number, number, number] = between(
          from,
          to,
          shares[1],
        );
        corners.push(
          px,
          py,
          pz,
          px,
          foot(py),
          pz,
          qx,
          qy,
          qz,
          qx,
          qy,
          qz,
          px,
          foot(py),
          pz,
          qx,
          foot(qy),
          qz,
        );
      }
    }
  if (depth === undefined)
    return { corners: Float64Array.from(corners), holds: "ground", seeds: new Float64Array(0), floor, spread };
  for (let at: number = 0; at < face; at += 9)
    for (const corner of [at, at + 6, at + 3])
      corners.push(corners[corner]!, foot(corners[corner + 1]!), corners[corner + 2]!);
  return {
    corners: Float64Array.from(corners),
    holds: "volume",
    seeds,
    floor: null,
    spread,
  };

  function lay(
    ring: readonly IAutoMovieEnvironmentPlanPoint[],
  ): IAutoMovieVector3[] {
    return ring.map(({ x, z }) => ({ x, y: 0, z }));
  }
  function areaOf(ring: readonly IAutoMovieEnvironmentPlanPoint[]): number {
    const twice: number = ring.reduce((sum, { x, z }, corner) => {
      const next: IAutoMovieEnvironmentPlanPoint = ring[(corner + 1) % ring.length]!;
      return sum + (x - ring[0]!.x) * (next.z - ring[0]!.z) - (z - ring[0]!.z) * (next.x - ring[0]!.x);
    }, 0);
    return Math.abs(twice) / 2;
  }
  /** The shares of a side between which it runs along an edge of the rim, or `null`. */
  function along(
    first: number,
    last: number,
    [from, to]: readonly [IAutoMovieEnvironmentPlanPoint, IAutoMovieEnvironmentPlanPoint],
  ): readonly [number, number] | null {
    const [ex, ez]: readonly [number, number] = [to.x - from.x, to.z - from.z];
    const length: number = Math.sqrt(ex * ex + ez * ez);
    const near: number = weldDistance(size);
    if (length <= near) return null;
    /** Metres along the edge from its begin, for each end of the side. */
    const ways: number[] = [];
    for (const corner of [first, last]) {
      const [x, z]: readonly [number, number] = [
        corners[corner]! - from.x,
        corners[corner + 2]! - from.z,
      ];
      if (Math.abs(x * ez - z * ex) > near * length) return null;
      ways.push((x * ex + z * ez) / length);
    }
    const [begin, end] = ways as [number, number];
    if (Math.abs(end - begin) <= near) return null;
    const shares: readonly [number, number] = [shareOf(begin), shareOf(end)];
    return Math.abs(shares[1] - shares[0]) * Math.abs(end - begin) <= near
      ? null
      : shares;

    /** The place on the side that is nearest to one of its ends and lies on the edge. An end on the edge stays as it is. */
    function shareOf(way: number): number {
      const own: number = way === begin ? 0 : 1;
      const held: number = Math.max(0, Math.min(length, way));
      return Math.abs(held - way) <= near
        ? own
        : (held - begin) / (end - begin);
    }
  }
  /** A point of a side. Its ends are its corners to the last bit. */
  function between(
    from: number,
    to: number,
    share: number,
  ): [number, number, number] {
    return [0, 1, 2].map((axis) =>
      share === 1
        ? corners[to + axis]!
        : corners[from + axis]! + share * (corners[to + axis]! - corners[from + axis]!),
    ) as [number, number, number];
  }
  /** Greatest height between the rule and the triangles, metres. */
  function riseOf(height: IAutoMovieHeightRule): number {
    if (height.kind === "graded")
      return drawing?.triangles.miss ??
      height.tolerance;
    if (height.kind !== "heightfield") return 0;
    const { columns, rows, samples } = height;
    let rise: number = 0;
    for (let row: number = 0; row + 1 < rows; ++row)
      for (let at: number = row * columns; at + 1 < (row + 1) * columns; ++at)
        rise =
          Math.max(rise, Math.abs(samples[at]! + samples[at + columns + 1]! - samples[at + 1]! - samples[at + columns]!) / 4);
    return rise;
  }
}

/** A ground in triangles. */
interface IGroundCorners extends Pick<
  ISurfaceGapBody,
  "holds" | "seeds" | "floor"
> {
  /** Nine numbers for each triangle, those of the face first. */
  readonly corners: Float64Array;
  /** Metres between the triangles and the height rule at most. */
  readonly spread: number;
}
