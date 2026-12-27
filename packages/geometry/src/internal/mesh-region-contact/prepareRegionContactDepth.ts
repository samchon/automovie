import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import type { INearestSurfacePoint } from "../mesh-nearest/INearestSurfacePoint";
import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IRegionContactDepth } from "./IRegionContactDepth";
import type { IRegionContactDepthQuery } from "./IRegionContactDepthQuery";
import type { IRegionContactFace } from "./IRegionContactFace";
import type { IRegionContactPocket } from "./IRegionContactPocket";
import type { IRegionContactTopology } from "./IRegionContactTopology";

/**
 * Prepare the depth reading of region contact: how deep the deepest vertex of
 * either region of a crossing pair lies inside the other.
 *
 * A region's vertices on the wrong side of the other region form a pocket the
 * crossing triangles enclose. The pocket is flooded from the corners of the
 * region's crossing triangles, along the region's edges, while a vertex stays
 * on that side of its closest point on the other region.
 *
 * The winding number just outside a vertex tells the wrong side where both
 * surfaces bound a volume. It is zero where the vertex stands as it belongs, also
 * behind the inner wall of a hollow whose outer wall it is part of. Above zero
 * the vertex lies in material, so it is deep behind the other region. Below
 * zero its wall has come through the opposite wall of the same material, so it is
 * deep in front of that wall. A surface with an open edge bounds nothing, and
 * behind it counts as the wrong side.
 *
 * A crossing triangle can have a corner owned by another
 * region. Both seeds and neighbours must belong to the region being
 * measured. A closest point on the other region's open rim cannot
 * establish an interior. Its lateral gap is not a depth. Within one region the
 * pocket cannot be told from the sheet that encloses it, so a region's
 * crossing of itself reads, for each crossing, the corners of either triangle
 * behind the other by their distance to it, takes the shallower triangle's,
 * since a far corner behind a crossed triangle's plane need not lie behind
 * the surface, and keeps the deepest crossing. Regions that cross without
 * a pocket on either side have no depth that could be read.
 *
 * As in Open3D's connected component walk, mark each neighbour on discovery.
 * Here the nodes are physical vertices and the negative side of the other
 * region defines the connected component. The acceptable compression belongs
 * to the verdict and cannot bound how far the component extends.
 * https://github.com/isl-org/Open3D/blob/2ce4f7e0270a53694e2be651496313256e453c89/cpp/open3d/geometry/TriangleMesh.cpp#L1520-L1545
 *
 * The nearest point can lie anywhere on the opposing region. A region
 * prepares its posed search at the first question and shares it across all
 * crossing pairs in this measurement. No search survives a subsequent pose.
 *
 * @reference [Open3D](https://github.com/isl-org/Open3D): the connected components of
 * triangles
 * @reference [Zhou, Grinspun, Zorin and Jacobson 2016](https://doi.org/10.1145/2897824.2925901), as
 * in [libigl](https://github.com/libigl/libigl/blob/main/include/igl/copyleft/cgal/propagate_winding_numbers.cpp):
 * a face stands in its place where the winding number is zero outside it and one inside
 */
export function prepareRegionContactDepth(
  input: IRegionContactTopology,
): (
  positions: ArrayLike<number>,
  face: (t: number) => IRegionContactFace,
) => IRegionContactDepthQuery {
  const {
    indices,
    triangleRegions,
    vertexRegions,
    representatives,
    regionalCopies,
    offsets,
    corners,
    regionTriangles,
    closed,
  }: IRegionContactTopology = input;
  const vertexCount: number = representatives.length;
  const solid: Uint32Array = Uint32Array.from(indices)
    .filter((_: number, corner: number): boolean => closed[Math.floor(corner / 3)] === 1);
  const seen: Int32Array = new Int32Array(vertexCount);
  let stamp: number = 0;
  const share: Float64Array = new Float64Array(3);

  /** Squared distance from a point to a triangle. */
  function reachFace(
    positions: ArrayLike<number>,
    t: number,
    px: number,
    py: number,
    pz: number,
  ): number {
    const a: number = 3 * indices[3 * t]!;
    const b: number = 3 * indices[3 * t + 1]!;
    const c: number = 3 * indices[3 * t + 2]!;
    return closestPointOnTriangle(
      px,
      py,
      pz,
      positions[a]!,
      positions[a + 1]!,
      positions[a + 2]!,
      positions[b]!,
      positions[b + 1]!,
      positions[b + 2]!,
      positions[c]!,
      positions[c + 1]!,
      positions[c + 2]!,
      share,
    );
  }

  function adjacentVertex(corner: number, step: number): number {
    const slot: number = corner % 3;
    return indices[corner - slot + (slot + step) % 3]!;
  }

  function neighbour(corner: number, step: number): number {
    return representatives[adjacentVertex(corner, step)]!;
  }

  /** Angle at an incident corner of a posed triangle. */
  function angleAt(
    positions: ArrayLike<number>,
    corner: number,
    twiceArea: number,
  ): number {
    const a: number = 3 * indices[corner]!;
    const b: number = 3 * adjacentVertex(corner, 1);
    const c: number = 3 * adjacentVertex(corner, 2);
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const vx: number = positions[c]! - positions[a]!;
    const vy: number = positions[c + 1]! - positions[a + 1]!;
    const vz: number = positions[c + 2]! - positions[a + 2]!;
    return atan2Binary64(twiceArea, ux * vx + uy * vy + uz * vz);
  }

  /** Add an incident unit normal weighted by its contribution to the sign. */
  function addNormal(
    sum: IAutoMovieVector3,
    plane: IRegionContactFace,
    weight: number,
  ): void {
    const scale: number = weight / plane.twiceArea;
    sum.x += plane.x * scale;
    sum.y += plane.y * scale;
    sum.z += plane.z * scale;
  }

  // Bærentzen and Aanæs (2005), equations 4–5. Both faces at an edge
  // contribute equally. At a vertex each contributes its own angle.
  // The sign uses the unnormalized sum, as in Engine's signed mesh query.
  // https://backend.orbit.dtu.dk/ws/files/3977815/B%C3%A6rentzen.pdf#page=4
  // Only the opposing region participates. Its link at a physical vertex
  // must be one oriented cycle. An open edge or fan gives no interior.
  const link: Map<number, number> = new Map();
  function prepareNormals(
    positions: ArrayLike<number>,
    face: (t: number) => IRegionContactFace,
  ): (t: number, mask: number) => IAutoMovieVector3 | null {
    // Adjacent pockets can reach a shared feature repeatedly. Cache both
    // its posed pseudonormal and an absent sign at an open regional rim.
    let cache: Map<string, IAutoMovieVector3 | null> | undefined;
    return (t: number, mask: number): IAutoMovieVector3 | null => {
      const plane: IRegionContactFace = face(t);
      if (plane.twiceArea === 0) return null;
      if (mask === 0) return plane;
      const region: number = triangleRegions[t]!;
      const edge: boolean = (mask & (mask - 1)) === 0;
      const bit: number = edge ? mask : 7 ^ mask;
      const corner: number = 3 * t + (bit === 1 ? 0 : bit === 2 ? 1 : 2);
      const a: number = edge
        ? neighbour(corner, 1)
        : representatives[indices[corner]!]!;
      const b: number = edge ? neighbour(corner, 2) : -1;
      const key: string = `${region}/${Math.min(a, b)}/${Math.max(a, b)}`;
      const cached: IAutoMovieVector3 | null | undefined = cache?.get(key);
      if (cached !== undefined) return cached;
      const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const valid: boolean = edge
        ? edgeNormal(sum, region, t, a, b, plane)
        : vertexNormal(sum, region, corner, a);
      const result: IAutoMovieVector3 | null = valid ? sum : null;
      (cache ??= new Map()).set(key, result);
      return result;
    };

    function edgeNormal(
      sum: IAutoMovieVector3,
      region: number,
      t: number,
      a: number,
      b: number,
      plane: IRegionContactFace,
    ): boolean {
      let twin: number = -1;
      for (let at: number = offsets[a]!; at < offsets[a + 1]!; ++at) {
        const corner: number = corners[at]!;
        const other: number = Math.floor(corner / 3);
        if (other === t || triangleRegions[other] !== region) continue;
        if (neighbour(corner, 1) === b) return false;
        if (neighbour(corner, 2) !== b) continue;
        if (twin !== -1) return false;
        twin = other;
      }
      if (twin === -1) return false;
      const other: IRegionContactFace = face(twin);
      if (other.twiceArea === 0) return false;
      addNormal(sum, plane, 1);
      addNormal(sum, other, 1);
      return true;
    }

    function vertexNormal(
      sum: IAutoMovieVector3,
      region: number,
      cornerOfHit: number,
      vertex: number,
    ): boolean {
      link.clear();
      for (let at: number = offsets[vertex]!; at < offsets[vertex + 1]!; ++at) {
        const corner: number = corners[at]!;
        const other: number = Math.floor(corner / 3);
        if (triangleRegions[other] !== region) continue;
        const from: number = neighbour(corner, 1);
        const incident: IRegionContactFace = face(other);
        if (link.has(from) || incident.twiceArea === 0) return false;
        addNormal(
          sum,
          incident,
          angleAt(positions, corner, incident.twiceArea),
        );
        link.set(from, neighbour(corner, 2));
      }
      const start: number = neighbour(cornerOfHit, 1);
      let current: number = start;
      do {
        const next: number | undefined = link.get(current);
        if (next === undefined) return false;
        link.delete(current);
        current = next;
      } while (current !== start);
      return link.size === 0;
    }
  }

  /** Does a vertex belong to a surface that bounds a volume? */
  function isClosedAt(v: number): boolean {
    return closed[Math.floor(corners[offsets[representatives[v]!]!]! / 3)] ===
      1;
  }

  /** Does a vertex lie strictly behind a crossing plane? */
  function behind(
    positions: ArrayLike<number>,
    v: number,
    t: number,
    plane: IRegionContactFace,
  ): boolean {
    const a: number = 3 * indices[3 * t]!;
    return (
      (positions[3 * v]! - positions[a]!) * plane.x +
      (positions[3 * v + 1]! - positions[a + 1]!) * plane.y +
      (positions[3 * v + 2]! - positions[a + 2]!) * plane.z < 0
    );
  }

  /** Distance to triangle `o` of `t`'s deepest corner behind its plane. */
  function sunk(
    positions: ArrayLike<number>,
    t: number,
    o: number,
    plane: IRegionContactFace,
  ): number {
    let deepest: number = 0;
    for (let corner: number = 0; corner < 3; ++corner) {
      const v: number = indices[3 * t + corner]!;
      if (!behind(positions, v, o, plane)) continue;
      deepest = Math.max(
        deepest,
        Math.sqrt(
          reachFace(
            positions,
            o,
            positions[3 * v]!,
            positions[3 * v + 1]!,
            positions[3 * v + 2]!,
          ),
        ),
      );
    }
    return deepest;
  }

  /** Deepest crossing, each read by the shallower of its two triangles. */
  function cornerDepth(
    positions: ArrayLike<number>,
    face: (t: number) => IRegionContactFace,
    crossings: readonly number[],
  ): number {
    let depth: number = 0;
    for (let at: number = 0; at < crossings.length; at += 2) {
      const t: number = crossings[at]!;
      const o: number = crossings[at + 1]!;
      depth = Math.max(
        depth,
        Math.min(sunk(positions, t, o, face(o)), sunk(positions, o, t, face(t))),
      );
    }
    return depth;
  }

  /**
   * Read the winding number just outside a vertex of a closed surface.
   *
   * At the vertex itself the solid angles of its own faces are missing, and what is
   * left adds the share of the sphere that its material fills, between none and all.
   */
  function prepareOutside(positions: ArrayLike<number>): (v: number) => number {
    const turns = new Map<number, number>();
    let wind: ReturnType<typeof createMeshWindingQuery> | undefined;
    return (v: number): number => {
      const known = turns.get(v);
      if (known !== undefined) return known;
      wind ??= createMeshWindingQuery({
        positions: Array.from(positions), normals: null, uvs: null, indices: solid, skin: null,
      });
      const value = Math.floor(
        wind([positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]).winding,
      );
      turns.set(v, value);
      return value;
    };
  }

  /** Depth of region `inner`'s pocket on the wrong side of region `outer`. */
  function pocketDepth(
    positions: ArrayLike<number>,
    normalAt: ReturnType<typeof prepareNormals>,
    outside: ReturnType<typeof prepareOutside>,
    regions: Map<number, ReturnType<typeof prepareNearestSurfacePoint>>,
    inner: number,
    outer: number,
    seeds: readonly number[],
  ): IRegionContactPocket | null {
    if (seeds.length === 0) return null;
    let nearest: ReturnType<typeof prepareNearestSurfacePoint> | undefined = regions.get(
      outer,
    );
    if (nearest === undefined) {
      nearest = prepareNearestSurfacePoint(
        positions,
        Array.from(regionTriangles[outer]!).flatMap((t: number): number[] =>
          [indices[3 * t]!, indices[3 * t + 1]!, indices[3 * t + 2]!]),
      );
      regions.set(outer, nearest);
    }
    const find: ReturnType<typeof prepareNearestSurfacePoint> = nearest;

    /** How far a vertex lies on the wrong side, or null where it does not. */
    function reach(v: number): number | null {
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      const pz: number = positions[3 * v + 2]!;
      // Of triangles at one distance the first is found, whatever the search meets first.
      const found: INearestSurfacePoint | null = find([px, py, pz]);
      if (found === null) return null;
      const t: number = regionTriangles[outer]![found.triangle]!;
      const mask: number = found.weights.reduce(
        (sum: number, weight: number, k: number): number => sum | (weight === 0 ? 1 << k : 0),
        0,
      );
      const normal: IAutoMovieVector3 | null = normalAt(t, mask);
      if (!normal) return null;
      // The nearest point shares its feature with every corner that weighs in it,
      // and the normal belongs to that feature.
      const near: number = 3 *
        indices[3 * t +
        (mask & 1 ? mask & 2 ? 2 : 1 : 0)]!;
      const side: number =
        (px - positions[near]!) * normal.x +
        (py - positions[near + 1]!) * normal.y +
        (pz - positions[near + 2]!) * normal.z;
      if (side === 0) return null;
      const turns: number = isClosedAt(v) && closed[t] === 1 ? outside(v) : 1;
      return turns !== 0 && turns > 0 === side < 0 ? found.distance : null;
    }

    ++stamp;
    let depth: number = 0;
    let vertex: number = -1;
    const pending: number[] = [];
    // A seam can have copies in distinct regions. Walk a physical point's
    // whole fan, but use the inner region's first copy in every traversal.
    function enqueue(v: number): void {
      const r: number = representatives[v]!;
      if (seen[r] === stamp) return;
      seen[r] = stamp;
      pending.push(
        vertexRegions[r] === inner ? r : regionalCopies.get(r)!.get(inner)!,
      );
    }
    for (const seed of seeds) enqueue(seed);
    while (pending.length > 0) {
      const v: number = pending.pop()!;
      const reached: number | null = reach(v);
      if (reached === null) continue;
      if (reached > depth || (reached === depth && v < vertex)) {
        vertex = v;
        depth = reached;
      }
      const r: number = representatives[v]!;
      for (let at: number = offsets[r]!; at < offsets[r + 1]!; ++at)
        for (let step: number = 1; step <= 2; ++step) {
          const next: number = adjacentVertex(corners[at]!, step);
          if (vertexRegions[next] === inner) enqueue(next);
        }
    }
    return vertex === -1 ? null : { vertex, depth };
  }

  return (
    positions: ArrayLike<number>,
    face: (t: number) => IRegionContactFace,
  ): IRegionContactDepthQuery => {
    const regions: Map<number, ReturnType<typeof prepareNearestSurfacePoint>> = new Map();
    const outside: ReturnType<typeof prepareOutside> = prepareOutside(
      positions,
    );
    let normals: ReturnType<typeof prepareNormals> | undefined;
    return (
      low: number,
      high: number,
      crossings: readonly number[],
    ): IRegionContactDepth => {
      if (low === high)
        return { depth: cornerDepth(positions, face, crossings), pockets: null };
      if (crossings.length === 0) return { depth: 0, pockets: [null, null] };
      const lowSeeds: number[] = [];
      const highSeeds: number[] = [];
      for (let at: number = 0; at < crossings.length; at += 2) {
        const t: number = crossings[at]!;
        const o: number = crossings[at + 1]!;
        const firstPlane: IRegionContactFace = face(t);
        const secondPlane: IRegionContactFace = face(o);
        const either: boolean = closed[t] === 1 && closed[o] === 1;
        for (let corner: number = 0; corner < 3; ++corner) {
          const tv: number = indices[3 * t + corner]!;
          if (
            vertexRegions[tv] === low &&
            (either || behind(positions, tv, o, secondPlane))
          )
            lowSeeds.push(tv);
          const ov: number = indices[3 * o + corner]!;
          if (
            vertexRegions[ov] === high &&
            (either || behind(positions, ov, t, firstPlane))
          )
            highSeeds.push(ov);
        }
      }
      if (lowSeeds.length === 0 && highSeeds.length === 0)
        return { depth: null, pockets: [null, null] };
      const normalAt: ReturnType<typeof prepareNormals> =
        normals ??= prepareNormals(positions, face);
      const first: IRegionContactPocket | null =
        pocketDepth(positions, normalAt, outside, regions, low, high, lowSeeds);
      const second: IRegionContactPocket | null =
        pocketDepth(
          positions,
          normalAt,
          outside,
          regions,
          high,
          low,
          highSeeds,
        );
      return {
        depth: first === null && second === null
          ? null
          : Math.max(first?.depth ?? 0, second?.depth ?? 0),
        pockets: [first, second],
      };
    };
  };
}
