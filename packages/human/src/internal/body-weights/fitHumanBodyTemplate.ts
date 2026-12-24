import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { prepareHumanTongueLiningQuery } from "../skin-rig/prepareHumanTongueLiningQuery";
import type { IHumanBodyTemplateFit } from "./IHumanBodyTemplateFit";
import type { IHumanBodyTemplateFitTarget } from "./IHumanBodyTemplateFitTarget";
import { humanBodyTemplateNormals } from "./humanBodyTemplateNormals";
import { shareHumanTemplateTriangle } from "./shareHumanTemplateTriangle";

/** A share that rounding alone can leave, the root of the unit round-off. */
const ROUNDING: number = Math.sqrt(Number.EPSILON);

/**
 * Lay a template registered by its joints onto the skin's surface.
 *
 * SOMA-X (01ab5b5, Apache-2.0) reads every other body through
 * `SOMA_wrap.obj`, its template wrapped onto that body's surface
 * (`docs/data_assets.md`, `soma/identity_model.py`
 * `_setup_topology_transfer`). Joints alone leave the two surfaces
 * centimetres apart. The wrap is the optimal step nonrigid ICP of Amberg,
 * Romdhani and Vetter 2007 (doi:10.1109/CVPR.2007.383165). At
 * each stiffness the two surfaces take their closest points and one linear
 * system moves the template.
 *
 * Correspondences follow Rusinkiewicz and Levoy 2001
 * (doi:10.1109/IM.2001.924423). Points come from both surfaces, so the floor
 * of the skin's fold draws the template's floor there instead of its walls.
 * Each takes the closest point of the triangles that do not turn away from it,
 * and rejects it when the two normals part by more than their 45 degrees. The
 * normals are those of the points, for the triangles at a sharp fold all lean
 * away from its vertex. A match counts by the square root of the cosine between the two normals, the
 * normal weighting of trimesh's `registration.py` `nricp_amberg` (MIT). A
 * closest point on the open boundary of its surface is no match, their
 * rejection of pairs on mesh boundaries.
 *
 * The system is the soft constraint of SOMA-X's `soma/geometry/laplacian.py`
 * `LaplacianMesh`: `|M⁻¹Ku|² + ℓ⁻⁴|u - d|²` over the displacement u, with K
 * the cotangent stiffness, M the lumped mass and d the offset to the matched
 * point. A wave of number k passes into u by `1 / (1 + (kℓ)⁴)`. ℓ falls by
 * halves from the match radius to `h / π`, the inverse of the largest wave
 * number a mesh of edge h carries. A vertex without a match follows its
 * neighbours.
 *
 * @param template The template registered on the skin's joints or landmarks.
 * @param target The skin's rest surface.
 * @param limit Largest accepted distance of a match, metres.
 * @returns The template's vertices on the skin, or null without a match.
 */
export function fitHumanBodyTemplate(
  template: IHumanBodyTemplateFitTarget,
  target: IHumanBodyTemplateFitTarget,
  limit: number,
): IHumanBodyTemplateFit | null {
  if (target.indices.length === 0) return null;
  const indices: Int32Array = Int32Array.from(template.indices);
  const { hidden }: IHumanBodyTemplateFitTarget = template;
  const rest: Float64Array = Float64Array.from(template.positions);
  const count: number = rest.length / 3;
  const { mass, diagonal, edges, sides, finest }: IBending = assembleBending(
    rest,
    indices,
  );
  const rim: Uint8Array = markRim(rest, indices);
  const bending: Float64Array = Float64Array.from(
    edges,
    (edge: IEdge): number => edge.value,
  );
  const skinPositions: Float64Array = Float64Array.from(target.positions);
  const skinMass: Float64Array = lumpMass(skinPositions, target.indices);
  const skinRim: Uint8Array = markRim(skinPositions, target.indices);
  const skin: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
    skinPositions,
    target.indices,
    false,
    true,
  );
  const surface: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
    rest,
    indices,
    false,
    true,
  );
  const nearest: IHumanTongueLiningQuery.INearest = {
    triangle: 0,
    point: new Float64Array(3),
  };
  const facing: IHumanTongueLiningQuery.IFacing = {
    normal: new Float64Array(3),
    cosine: 0,
  };
  const corners: Int32Array = new Int32Array(3);
  const shares: Float64Array = new Float64Array(3);
  const empty: Float64Array = new Float64Array(0);
  const system: Parameters<
    typeof AutoMovieGeometryMath.prepareQuadraticFactor
  >[0] = {
    n: count,
    m: 0,
    equalities: 0,
    p: diagonal,
    edges,
    q: new Float64Array(count),
    columns: new Int32Array(count + 1),
    rows: new Int32Array(0),
    values: empty,
    b: empty,
    originalRows: new Int32Array(0),
    signs: empty,
    d: new Float64Array(count).fill(1),
    e: empty,
    c: 1,
    normq: 0,
    normb: 0,
  };
  // The matches only fill the bending form's own entries.
  const factor: ReturnType<
    typeof AutoMovieGeometryMath.prepareQuadraticFactor
  > = AutoMovieGeometryMath.prepareQuadraticFactor(system);

  /** The closest facing point of one surface to a vertex of the other. */
  function match(
    from: Float64Array,
    fromNormals: ArrayLike<number>,
    v: number,
    query: IHumanTongueLiningQuery,
    to: Float64Array,
    toNormals: ArrayLike<number>,
    triangles: ArrayLike<number>,
    border: Uint8Array,
  ): number {
    const o: number = 3 * v;
    for (let axis: number = 0; axis < 3; ++axis)
      facing.normal[axis] = fromNormals[o + axis]!;
    const distance: number = query.queryWithin(
      from[o]!,
      from[o + 1]!,
      from[o + 2]!,
      limit,
      undefined,
      nearest,
      facing,
    );
    if (distance > limit) return 0;
    for (let k: number = 0; k < 3; ++k)
      corners[k] = triangles[3 * nearest.triangle + k]!;
    shareHumanTemplateTriangle(to, corners, nearest.point, shares);
    // A point on the boundary's edge keeps a rounding share of the third
    // corner.
    if (
      shares.every(
        (share: number, k: number): boolean =>
          share <= ROUNDING || border[corners[k]!] === 1,
      )
    )
      return 0;
    let dot: number = 0;
    let square: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      let n: number = 0;
      for (let k: number = 0; k < 3; ++k)
        n += shares[k]! * toNormals[3 * corners[k]! + axis]!;
      dot += n * facing.normal[axis]!;
      square += n * n;
    }
    const cosine: number = dot / Math.sqrt(square);
    return cosine >= Math.SQRT1_2 ? Math.sqrt(cosine) : 0;
  }

  let positions: Float64Array = rest;
  let normals: Float64Array = Float64Array.from(template.normals);
  let stages: number = 0;
  for (let scale: number = limit;; scale /= 2) {
    const last: boolean = scale <= finest;
    const pull: number = 1 /
      AutoMovieGeometryMath.pow(Math.max(scale, finest), 4);
    const p: Float64Array = Float64Array.from(diagonal);
    edges.forEach((edge: IEdge, e: number): void => {
      edge.value = bending[e]!;
    });
    const right: Float64Array[] = [0, 1, 2].map(
      (): Float64Array => new Float64Array(count),
    );
    let matched: number = 0;
    for (let v: number = 0; v < count; ++v) {
      if (mass[v] === 0 || hidden?.[v] === 1) continue;
      const cosine: number = match(
        positions,
        normals,
        v,
        skin,
        skinPositions,
        target.normals,
        target.indices,
        skinRim,
      );
      if (cosine === 0) continue;
      ++matched;
      const weight: number = pull * mass[v]! * cosine;
      p[v] = p[v]! + weight;
      for (let axis: number = 0; axis < 3; ++axis)
        right[axis]![v] =
          right[axis]![v]! +
          weight * (nearest.point[axis]! - rest[3 * v + axis]!);
    }
    for (let v: number = 0; v < skinMass.length; ++v) {
      if (skinMass[v] === 0) continue;
      const cosine: number = match(
        skinPositions,
        target.normals,
        v,
        surface,
        positions,
        normals,
        indices,
        rim,
      );
      if (
        cosine === 0 ||
        corners.some((corner: number): boolean => hidden?.[corner] === 1)
      )
        continue;
      ++matched;
      const weight: number = pull * skinMass[v]! * cosine;
      for (let k: number = 0; k < 3; ++k) {
        const c: number = corners[k]!;
        p[c] = p[c]! + weight * shares[k]! * shares[k]!;
        const edge: IEdge = edges[sides[3 * nearest.triangle + k]!]!;
        edge.value += weight * shares[k]! * shares[(k + 1) % 3]!;
      }
      for (let axis: number = 0; axis < 3; ++axis) {
        let offset: number = skinPositions[3 * v + axis]!;
        for (let k: number = 0; k < 3; ++k)
          offset -= shares[k]! * rest[3 * corners[k]! + axis]!;
        for (let k: number = 0; k < 3; ++k)
          right[axis]![corners[k]!] =
            right[axis]![corners[k]!]! + weight * shares[k]! * offset;
      }
    }
    if (matched === 0) return null;
    const solve: ReturnType<ReturnType<typeof factor>["update"]> = factor({
      ...system,
      p,
    }).update(empty);
    if (solve === null) throw new Error("Cannot factor the template's fit.");
    const next: Float64Array = Float64Array.from(rest);
    right.forEach((side: Float64Array, axis: number): void => {
      const moved: Float64Array | undefined = solve(side);
      if (moved === undefined) throw new Error("The template's fit failed.");
      for (let v: number = 0; v < count; ++v)
        next[3 * v + axis] = next[3 * v + axis]! + moved[v]!;
    });
    positions = next;
    normals = humanBodyTemplateNormals(positions, indices);
    surface.refit(positions);
    ++stages;
    if (last) return { positions, normals, surface, stages };
  }
}

interface IEdge {
  row: number;
  column: number;
  value: number;
}

interface IBending {
  mass: Float64Array;
  diagonal: Float64Array;
  edges: IEdge[];
  /** The entry of `edges` along each triangle's side from corner k to k + 1. */
  sides: Int32Array;
  /**
   * Inverse wave number of the shortest wave the root mean square edge
   * carries, metres.
   */
  finest: number;
}

/**
 * One at the vertices of the edges with a single triangle. Vertices at one
 * place count as one, for a seam opens no surface.
 */
function markRim(
  positions: Float64Array,
  indices: ArrayLike<number>,
): Uint8Array {
  const count: number = positions.length / 3;
  const places: Map<string, number> = new Map();
  const first: Int32Array = new Int32Array(count);
  for (let v: number = 0; v < count; ++v) {
    const key: string = positions.subarray(3 * v, 3 * v + 3).join();
    const found: number = places.get(key) ?? v;
    if (found === v) places.set(key, v);
    first[v] = found;
  }
  const uses: Map<number, number> = new Map();
  for (let at: number = 0; at < indices.length; ++at) {
    const a: number = first[indices[at]!]!;
    const b: number = first[indices[at % 3 === 2 ? at - 2 : at + 1]!]!;
    const key: number = count * Math.min(a, b) + Math.max(a, b);
    uses.set(key, (uses.get(key) ?? 0) + 1);
  }
  const open: Uint8Array = new Uint8Array(count);
  for (const [key, times] of uses)
    if (times === 1) {
      open[Math.floor(key / count)] = 1;
      open[key % count] = 1;
    }
  return open.map((_: number, v: number): number => open[first[v]!]!);
}

/** A third of each triangle's area at its corners. */
function lumpMass(
  positions: Float64Array,
  indices: ArrayLike<number>,
): Float64Array {
  const mass: Float64Array = new Float64Array(positions.length / 3);
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = 3 * indices[t]!;
    const b: number = 3 * indices[t + 1]!;
    const c: number = 3 * indices[t + 2]!;
    const ux: number = positions[b]! - positions[a]!;
    const uy: number = positions[b + 1]! - positions[a + 1]!;
    const uz: number = positions[b + 2]! - positions[a + 2]!;
    const wx: number = positions[c]! - positions[a]!;
    const wy: number = positions[c + 1]! - positions[a + 1]!;
    const wz: number = positions[c + 2]! - positions[a + 2]!;
    const sixth: number =
      Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 6;
    for (let k: number = 0; k < 3; ++k)
      mass[indices[t + k]!] = mass[indices[t + k]!]! + sixth;
  }
  return mass;
}

/** Lumped mass and the bending form `K M⁻¹ K` of one surface. */
function assembleBending(
  positions: Float64Array,
  indices: Int32Array,
): IBending {
  const count: number = positions.length / 3;
  const mass: Float64Array = lumpMass(positions, indices);
  const stiffness: Map<number, number>[] = Array.from(
    { length: count },
    (): Map<number, number> => new Map(),
  );
  let squares: number = 0;
  for (let t: number = 0; t < indices.length; t += 3) {
    const corner: number[] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    const side: number[][] = corner.map((_, k: number): number[] =>
      [0, 1, 2].map(
        (axis: number): number =>
          positions[3 * corner[(k + 2) % 3]! + axis]! -
          positions[3 * corner[(k + 1) % 3]! + axis]!,
      ),
    );
    const [u, w]: number[][] = [side[1]!, side[2]!];
    const area2: number = Math.hypot(
      u![1]! * w![2]! - u![2]! * w![1]!,
      u![2]! * w![0]! - u![0]! * w![2]!,
      u![0]! * w![1]! - u![1]! * w![0]!,
    );
    for (const s of side)
      squares += s[0]! * s[0]! + s[1]! * s[1]! + s[2]! * s[2]!;
    for (let k: number = 0; k < 3; ++k) {
      const a: number = corner[(k + 1) % 3]!;
      const b: number = corner[(k + 2) % 3]!;
      const e: number[] = side[(k + 1) % 3]!;
      const f: number[] = side[(k + 2) % 3]!;
      // Half the cotangent of the angle opposite edge ab.
      const half: number =
        area2 === 0
          ? 0
          : -(e[0]! * f[0]! + e[1]! * f[1]! + e[2]! * f[2]!) / area2 / 2;
      for (const [i, j, value] of [
        [a, a, half],
        [b, b, half],
        [a, b, -half],
        [b, a, -half],
      ] as const)
        stiffness[i]!.set(j, (stiffness[i]!.get(j) ?? 0) + value);
    }
  }
  const diagonal: Float64Array = new Float64Array(count);
  const edges: IEdge[] = [];
  const line: Map<number, number> = new Map();
  const slots: Map<number, number> = new Map();
  for (let i: number = 0; i < count; ++i) {
    line.clear();
    for (const [k, value] of stiffness[i]!)
      for (const [j, other] of stiffness[k]!)
        if (j >= i)
          line.set(j, (line.get(j) ?? 0) + (value * other) / mass[k]!);
    // A vertex of no triangle stays at its place.
    if (mass[i] === 0) diagonal[i] = 1;
    for (const [j, value] of line)
      if (j === i) diagonal[i] = value;
      else {
        if (stiffness[i]!.has(j)) slots.set(count * i + j, edges.length);
        edges.push({ row: i, column: j, value });
      }
  }
  return {
    mass,
    diagonal,
    edges,
    sides: Int32Array.from(indices, (a: number, at: number): number => {
      const b: number = indices[at % 3 === 2 ? at - 2 : at + 1]!;
      return slots.get(count * Math.min(a, b) + Math.max(a, b))!;
    }),
    finest: Math.sqrt(squares / indices.length) / Math.PI,
  };
}
