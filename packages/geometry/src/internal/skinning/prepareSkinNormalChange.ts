import type { IAutoMovieMesh } from "@automovie/interface";

import type { ISkinNormalChange } from "./ISkinNormalChange";
import { restoreSkinOffset } from "./restoreSkinOffset";
import { subtractUnitNormals } from "./subtractUnitNormals";

/**
 * Prepare how the normals of a mesh change between two posed places of its vertices.
 *
 * Each posed face adds its cross product to its three corners, once at either place. The
 * difference of the two unit normals goes back to the rest frame through the inverse of the
 * vertex's blend, because a shader turns it by the blend itself.
 *
 * @param mesh The mesh at rest, for its faces.
 * @param vertices The vertices to read. Faces round them are read whole.
 * @param smooth The first copy of each vertex that is shaded as one with it
 *   (`resolveSmoothVertices`).
 * @reference [three.js](https://github.com/mrdoob/three.js): vertex normals from the
 *   sum of incident face cross products
 */
export function prepareSkinNormalChange(
  mesh: Pick<IAutoMovieMesh, "positions" | "indices">,
  vertices: Int32Array,
  smooth: Int32Array,
): ISkinNormalChange {
  const size: number = mesh.positions.length;
  const corners: ArrayLike<number> = mesh.indices ??
    Int32Array.from({ length: size / 3 }, (_, i): number => i);
  // The sum of a listed vertex, one for all of its smooth copies, and -1 at a
  // point that no listed vertex stands on.
  const slots: Int32Array = new Int32Array(size / 3).fill(-1);
  for (let i: number = 0; i < vertices.length; ++i)
    slots[smooth[vertices[i]!]!] = i;
  const faces: number[] = [];
  const owners: number[] = [];
  // Corners that stand under a face and are not listed themselves.
  const near: Uint8Array = new Uint8Array(slots.length);
  for (let t: number = 0; t < corners.length; t += 3) {
    const [a, b, c]: readonly [number, number, number] = [
      corners[t]!,
      corners[t + 1]!,
      corners[t + 2]!,
    ];
    const owned: number[] = [
      slots[smooth[a]!]!,
      slots[smooth[b]!]!,
      slots[smooth[c]!]!,
    ];
    if (owned.every((slot): boolean => slot === -1)) continue;
    faces.push(a, b, c);
    owners.push(...owned);
    near[a] = 1;
    near[b] = 1;
    near[c] = 1;
  }
  for (const v of vertices) near[v] = 0;
  const triangles: Int32Array = Int32Array.from(faces);
  const targets: Int32Array = Int32Array.from(owners);
  const rim: Int32Array = Int32Array.from(
    [...near.keys()].filter((v): boolean => near[v] === 1),
  );
  const sums: Float64Array = new Float64Array(3 * vertices.length);
  const plain: Float64Array = new Float64Array(3 * vertices.length);
  const back: Float64Array = new Float64Array(3);
  return { rim, write };

  function write(
    base: Float64Array,
    points: Float64Array,
    blends: Float64Array,
    out: Float64Array,
    longest?: number,
  ): number {
    let short: number = 0;
    plain.fill(0);
    sums.fill(0);
    for (let t: number = 0; t < triangles.length; t += 3) {
      add(t, plain, base);
      add(t, sums, points);
    }
    for (let i: number = 0; i < sums.length; i += 3)
      subtractUnitNormals(sums, plain, i);
    for (let i: number = 0; i < vertices.length; ++i) {
      const sum: number = 3 * slots[smooth[vertices[i]!]!]!;
      back.fill(0);
      short = Math.max(short, restoreSkinOffset(
        blends,
        9 * i,
        sums[sum]!,
        sums[sum + 1]!,
        sums[sum + 2]!,
        back,
        0,
        longest,
      ));
      out.set(back, 3 * vertices[i]!);
    }
    return short;
  }

  /** Add one posed face to the sums of its corners. */
  function add(t: number, into: Float64Array, points: Float64Array): void {
    const a: number = 3 * triangles[t]!;
    const b: number = 3 * triangles[t + 1]!;
    const c: number = 3 * triangles[t + 2]!;
    const [x, y, z]: readonly [number, number, number] = [
      points[a]!,
      points[a + 1]!,
      points[a + 2]!,
    ];
    const bx: number = points[b]! - x;
    const by: number = points[b + 1]! - y;
    const bz: number = points[b + 2]! - z;
    const cx: number = points[c]! - x;
    const cy: number = points[c + 1]! - y;
    const cz: number = points[c + 2]! - z;
    for (let k: number = t; k < t + 3; ++k) {
      const i: number = 3 * targets[k]!;
      if (i < 0) continue;
      into[i] = into[i]! + by * cz - bz * cy;
      into[i + 1] = into[i + 1]! + bz * cx - bx * cz;
      into[i + 2] = into[i + 2]! + bx * cy - by * cx;
    }
  }
}
