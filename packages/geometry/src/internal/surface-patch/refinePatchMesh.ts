import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IPatchEdge } from "./IPatchEdge";
import type { IPatchMesh } from "./IPatchMesh";
import { patchNormals } from "./patchNormals";
import { patchTriangleNormal } from "./patchTriangleNormal";
import { readPatchEdges } from "./readPatchEdges";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Bring a patch's inner edges to the lengths asked for and its triangles near
 * to equilateral: split edges over 4/3 of the length, collapse edges under 4/5,
 * turn edges to the Delaunay side, then slide each inner vertex in its tangent
 * plane to the centroid of its neighbours weighted by area (Botsch and Kobbelt,
 * A remeshing approach to multiresolution modeling, SGP 2004, section 4; the
 * two bounds are where one split or one collapse brings an edge nearer to the
 * length). Boundary vertices and segments stay.
 *
 * @param length Wanted edge length at a vertex.
 * @param most Vertices the mesh may reach; splitting stops there.
 * @returns Whether every edge could be divided within that count.
 */
export function refinePatchMesh(
  mesh: IPatchMesh,
  length: (vertex: number) => number,
  most: number,
): boolean {
  let ample: boolean = true;
  const lengths: number[] = [];
  const count = (): number => mesh.positions.length / 3;
  for (let v: number = 0; v < count(); ++v) lengths.push(length(v));
  const edges = (): IPatchEdge[] => [
    ...readPatchEdges(mesh.triangles, count())!.values(),
  ];
  const size = (e: IPatchEdge): number => distance(mesh.positions, e.a, e.b);
  const wanted = (e: IPatchEdge): number => (lengths[e.a]! + lengths[e.b]!) / 2;

  // Split the longest first, one edge of a triangle in each pass. An edge
  // between two boundary vertices always gets a vertex, so no triangle is held
  // by its boundary alone.
  for (;;) {
    const long: IPatchEdge[] = edges()
      .filter(
        (e) =>
          e.left !== -1 &&
          e.right !== -1 &&
          (e.b < mesh.fixed || size(e) > (4 / 3) * wanted(e)),
      )
      .sort((x, y) => size(y) / wanted(y) - size(x) / wanted(x));
    const touched: Set<number> = new Set();
    for (const e of long) {
      if (count() >= most) {
        ample = false;
        break;
      }
      if (touched.has(e.left) || touched.has(e.right)) continue;
      touched.add(e.left).add(e.right);
      const middle: number = count();
      for (let d: number = 0; d < 3; ++d)
        mesh.positions.push(
          (mesh.positions[3 * e.a + d]! + mesh.positions[3 * e.b + d]!) / 2,
        );
      lengths.push(wanted(e));
      replace(mesh.triangles, e.left, [e.a, middle, e.leftTip]);
      replace(mesh.triangles, e.right, [e.b, middle, e.rightTip]);
      mesh.triangles.push(middle, e.b, e.leftTip, middle, e.a, e.rightTip);
    }
    if (touched.size === 0) break;
    turnPatchEdges(mesh);
  }
  collapseShort(mesh, lengths);
  turnPatchEdges(mesh);
  slidePatchVertices(mesh);
  return ample;
}

/** Overwrite one triangle. */
function replace(
  triangles: number[],
  at: number,
  corners: readonly [number, number, number],
): void {
  for (let k: number = 0; k < 3; ++k) triangles[3 * at + k] = corners[k]!;
}

function distance(positions: readonly number[], a: number, b: number): number {
  return hypotBinary64(
    positions[3 * a]! - positions[3 * b]!,
    positions[3 * a + 1]! - positions[3 * b + 1]!,
    positions[3 * a + 2]! - positions[3 * b + 2]!,
  );
}

/**
 * Collapse edges under 4/5 of their wanted length onto their middle, or onto
 * their boundary vertex, where the mesh stays a surface, no triangle turns
 * over and no edge becomes too long.
 */
function collapseShort(mesh: IPatchMesh, lengths: number[]): void {
  const { positions, fixed } = mesh;
  for (;;) {
    const count: number = positions.length / 3;
    const around: number[][] = Array.from({ length: count }, () => []);
    for (let i: number = 0; i < mesh.triangles.length; ++i)
      around[mesh.triangles[i]!]!.push(Math.floor(i / 3));
    const ring = (v: number): Set<number> => {
      const out: Set<number> = new Set();
      for (const t of around[v]!)
        for (let k: number = 0; k < 3; ++k) out.add(mesh.triangles[3 * t + k]!);
      out.delete(v);
      return out;
    };
    const locked: Uint8Array = new Uint8Array(count);
    const removed: Set<number> = new Set();
    const gone: Set<number> = new Set();
    const short: IPatchEdge[] = [
      ...readPatchEdges(mesh.triangles, count)!.values(),
    ]
      .filter(
        (e) =>
          e.b >= fixed &&
          distance(positions, e.a, e.b) <
            (0.8 * (lengths[e.a]! + lengths[e.b]!)) / 2,
      )
      .sort(
        (x, y) =>
          distance(positions, x.a, x.b) - distance(positions, y.a, y.b),
      );
    for (const e of short) {
      const near: Set<number> = ring(e.a);
      const far: Set<number> = ring(e.b);
      const all: number[] = [e.a, e.b, ...near, ...far];
      if (all.some((v) => locked[v] === 1)) continue;
      // The two rings may share the two opposite corners only.
      if ([...near].filter((v) => far.has(v)).length !== 2) continue;
      const to: [number, number, number] = [0, 0, 0];
      for (let d: number = 0; d < 3; ++d)
        to[d] =
          e.a < fixed
            ? positions[3 * e.a + d]!
            : (positions[3 * e.a + d]! + positions[3 * e.b + d]!) / 2;
      const kept: number[] = [...around[e.a]!, ...around[e.b]!].filter(
        (t) => t !== e.left && t !== e.right,
      );
      const before: AutoMovieVector3Tuple[] = kept.map((t) => facing(t));
      const old: number[] = [e.a, e.b].flatMap((v) =>
        positions.slice(3 * v, 3 * v + 3),
      );
      const put = (v: number, p: readonly number[]): void => {
        for (let d: number = 0; d < 3; ++d) positions[3 * v + d] = p[d]!;
      };
      put(e.a, to);
      put(e.b, to);
      const stands: boolean =
        kept.every((t, i) => {
          const after: AutoMovieVector3Tuple = facing(t);
          const was: AutoMovieVector3Tuple = before[i]!;
          return after[0] * was[0] + after[1] * was[1] + after[2] * was[2] > 0;
        }) &&
        [...near, ...far].every(
          (v) =>
            v === e.a ||
            v === e.b ||
            distance(positions, e.a, v) <=
              (4 / 3) * Math.max(lengths[v]!, lengths[e.a]!),
        );
      if (!stands) {
        put(e.a, old.slice(0, 3));
        put(e.b, old.slice(3));
        continue;
      }
      for (const v of all) locked[v] = 1;
      for (const t of around[e.b]!)
        for (let k: number = 0; k < 3; ++k)
          if (mesh.triangles[3 * t +
            k] === e.b)
            mesh.triangles[3 * t +
            k] = e.a;
      gone.add(e.left).add(e.right);
      removed.add(e.b);
    }
    if (removed.size === 0) return;
    const place: number[] = [];
    let kept: number = 0;
    for (let v: number = 0; v < count; ++v) {
      place.push(kept);
      if (removed.has(v)) continue;
      for (let d: number = 0; d < 3; ++d)
        positions[3 * kept + d] = positions[3 * v + d]!;
      lengths[kept] = lengths[v]!;
      ++kept;
    }
    positions.length = 3 * kept;
    lengths.length = kept;
    mesh.triangles = mesh.triangles
      .filter((_, i) => !gone.has(Math.floor(i / 3)))
      .map((v) => place[v]!);
  }
  function facing(t: number): AutoMovieVector3Tuple {
    return patchTriangleNormal(
      positions,
      mesh.triangles[3 * t]!,
      mesh.triangles[3 * t + 1]!,
      mesh.triangles[3 * t + 2]!,
    );
  }
}

/**
 * Turn every inner edge whose two opposite angles exceed half a turn together,
 * until none does: the intrinsic Delaunay condition, under which the cotangent
 * weights of inner edges are not negative (Bobenko and Springborn, A discrete
 * Laplace-Beltrami operator for simplicial surfaces, 2007).
 */
function turnPatchEdges(mesh: IPatchMesh): void {
  const { positions, triangles } = mesh;
  const count: number = positions.length / 3;
  const corner = (tip: number, a: number, b: number): number => {
    let dot: number = 0;
    for (let d: number = 0; d < 3; ++d)
      dot +=
        (positions[3 * a + d]! - positions[3 * tip + d]!) *
        (positions[3 * b + d]! - positions[3 * tip + d]!);
    const n: AutoMovieVector3Tuple = patchTriangleNormal(positions, tip, a, b);
    return atan2Binary64(hypotBinary64(n[0], n[1], n[2]), dot);
  };
  // Each pass turns edges that share no triangle. The sum of the squared edge
  // lengths' cotangent energy falls with each turn on a plane; on a bent patch
  // the count of passes is bounded by the count of vertices.
  for (let pass: number = 0; pass < count; ++pass) {
    const edges: Map<number, IPatchEdge> = readPatchEdges(triangles, count)!;
    const touched: Set<number> = new Set();
    const made: Set<number> = new Set();
    for (const e of edges.values()) {
      if (e.left === -1 || e.right === -1) continue;
      if (touched.has(e.left) || touched.has(e.right)) continue;
      const { a, b, leftTip: p, rightTip: q } = e;
      if (
        corner(p, a, b) + corner(q, a, b) <=
        Math.PI * (1 + 64 * Number.EPSILON)
      )
        continue;
      const turned: number = Math.min(p, q) * count + Math.max(p, q);
      if (edges.has(turned) || made.has(turned)) continue;
      // Neither new triangle may face away from the pair it replaces.
      const old: AutoMovieVector3Tuple = patchTriangleNormal(
        positions,
        a,
        b,
        p,
      );
      const other: AutoMovieVector3Tuple = patchTriangleNormal(
        positions,
        b,
        a,
        q,
      );
      const sum: number[] = old.map((x, d) => x + other[d]!);
      const faces = (n: AutoMovieVector3Tuple): boolean =>
        n[0] * sum[0]! + n[1] * sum[1]! + n[2] * sum[2]! > 0;
      if (
        !faces(patchTriangleNormal(positions, a, q, p)) ||
        !faces(patchTriangleNormal(positions, q, b, p))
      )
        continue;
      touched.add(e.left).add(e.right);
      made.add(turned);
      replace(triangles, e.left, [a, q, p]);
      replace(triangles, e.right, [q, b, p]);
    }
    if (touched.size === 0) return;
  }
}

/** Slide inner vertices within their tangent planes to their rings' centroids. */
function slidePatchVertices(mesh: IPatchMesh): void {
  const { positions, triangles, fixed } = mesh;
  const normals: Float64Array = patchNormals(positions, triangles);
  const sum: Float64Array = new Float64Array(positions.length);
  const weight: Float64Array = new Float64Array(positions.length / 3);
  for (let t: number = 0; t < triangles.length; t += 3) {
    const [a, b, c]: number[] = [
      triangles[t]!,
      triangles[t + 1]!,
      triangles[t + 2]!,
    ];
    const n: AutoMovieVector3Tuple = patchTriangleNormal(
      positions,
      a!,
      b!,
      c!,
    );
    const area: number = hypotBinary64(n[0], n[1], n[2]);
    for (const v of [a!, b!, c!]) {
      weight[v]! += area;
      for (let d: number = 0; d < 3; ++d)
        sum[3 * v + d]! +=
          (area *
            (positions[3 * a! + d]! +
              positions[3 * b! + d]! +
              positions[3 * c! + d]!)) /
          3;
    }
  }
  for (let v: number = fixed; v < weight.length; ++v) {
    if (weight[v]! <= 0) continue;
    let along: number = 0;
    for (let d: number = 0; d < 3; ++d) {
      sum[3 * v + d] = sum[3 * v + d]! / weight[v]! - positions[3 * v + d]!;
      along += sum[3 * v + d]! * normals[3 * v + d]!;
    }
    for (let d: number = 0; d < 3; ++d)
      positions[3 * v + d]! += sum[3 * v + d]! - along * normals[3 * v + d]!;
  }
}
