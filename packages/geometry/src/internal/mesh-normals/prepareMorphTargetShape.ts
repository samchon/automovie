import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { IMorphTargetPose } from "./IMorphTargetPose";
import type { IMorphTargetShape } from "./IMorphTargetShape";

/**
 * Prepare the morph targets of a surface from the shifts of its vertices.
 *
 * A target lists every corner of a triangle that has a moved one, with its
 * shift and the change of its normal: the area-weighted normal of the moved
 * surface less the rest normal. The triangles round each vertex are gathered
 * once and serve every target, so a target costs what it moves.
 *
 * A target that corrects a skinned pose is shaded in that pose. The renderer
 * adds the change to the rest normal and turns the sum with the vertex, so the
 * normal of the posed surface is carried back before the rest normal is taken
 * from it (Lewis, Cordner and Fong 2000). Its shape at rest undoes a blend that
 * varies along the surface and is seen by no one.
 *
 * A vertex whose triangles have no area, or cancel to their rounding, keeps its
 * rest normal.
 *
 * @param mesh The rest surface with its area-weighted unit normals.
 * @returns The target of a shift per vertex, flat XYZ, and the vertices that it
 *   moves. The caller owns and clears the shifts.
 */
export function prepareMorphTargetShape(mesh: {
  positions: ArrayLike<number>;
  normals: ArrayLike<number>;
  indices: ArrayLike<number>;
}): (
  shift: Float64Array,
  moved: readonly number[],
  pose?: IMorphTargetPose,
) => IMorphTargetShape {
  const { positions, normals, indices }: typeof mesh = mesh;
  const count: number = positions.length / 3;
  // The triangles round vertex v are fan[start[v]] to fan[start[v + 1]].
  const start: Int32Array = new Int32Array(count + 1);
  for (let k: number = 0; k < indices.length; ++k) ++start[indices[k]! + 1]!;
  for (let v: number = 0; v < count; ++v) start[v + 1]! += start[v]!;
  const next: Int32Array = start.slice(0, count);
  const fan: Int32Array = new Int32Array(indices.length);
  for (let k: number = 0; k < indices.length; ++k)
    fan[next[indices[k]!]!++] = Math.floor(k / 3);

  // The last call that turned a vertex, placed it or read a triangle.
  const turned: Int32Array = new Int32Array(count);
  const placed: Int32Array = new Int32Array(count);
  const taken: Int32Array = new Int32Array(indices.length / 3);
  const place: Float64Array = new Float64Array(3 * count);
  const sum: Float64Array = new Float64Array(3 * count);
  const size: Float64Array = new Float64Array(count);
  const out: number[] = [0, 0, 0];
  let call: number = 0;

  return (
    shift: Float64Array,
    moved: readonly number[],
    pose?: IMorphTargetPose,
  ): IMorphTargetShape => {
    ++call;
    const vertices: number[] = [];
    for (const m of moved)
      for (let q: number = start[m]!; q < start[m + 1]!; ++q)
        for (let k: number = 0; k < 3; ++k) {
          const v: number = indices[3 * fan[q]! + k]!;
          if (turned[v] === call) continue;
          turned[v] = call;
          vertices.push(v);
          sum.fill(0, 3 * v, 3 * v + 3);
          size[v] = 0;
        }

    /** The offset of a vertex's place, laid once in a call. */
    function lay(v: number): number {
      const o: number = 3 * v;
      if (placed[v] === call) return o;
      placed[v] = call;
      if (pose === undefined)
        for (let k: number = o; k < o + 3; ++k)
          place[k] = positions[k]! + shift[k]!;
      else {
        pose.at(v, out);
        for (let k: number = 0; k < 3; ++k) place[o + k] = out[k]!;
      }
      return o;
    }
    for (const v of vertices)
      for (let q: number = start[v]!; q < start[v + 1]!; ++q) {
        const t: number = fan[q]!;
        if (taken[t] === call) continue;
        taken[t] = call;
        const a: number = lay(indices[3 * t]!);
        const b: number = lay(indices[3 * t + 1]!);
        const c: number = lay(indices[3 * t + 2]!);
        const ux: number = place[b]! - place[a]!;
        const uy: number = place[b + 1]! - place[a + 1]!;
        const uz: number = place[b + 2]! - place[a + 2]!;
        const vx: number = place[c]! - place[a]!;
        const vy: number = place[c + 1]! - place[a + 1]!;
        const vz: number = place[c + 2]! - place[a + 2]!;
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        const reach: number = hypotBinary64(ux, uy, uz) * hypotBinary64(vx, vy, vz);
        for (let k: number = 0; k < 3; ++k) {
          const w: number = indices[3 * t + k]!;
          if (turned[w] !== call) continue;
          sum[3 * w]! += nx;
          sum[3 * w + 1]! += ny;
          sum[3 * w + 2]! += nz;
          size[w]! += reach;
        }
      }

    const shape: IMorphTargetShape = {
      indices: vertices.sort((a: number, b: number): number => a - b),
      positions: [],
      normals: [],
    };
    for (const v of vertices) {
      const o: number = 3 * v;
      const normal: number[] = [sum[o]!, sum[o + 1]!, sum[o + 2]!];
      const seen: boolean =
        hypotBinary64(normal[0]!, normal[1]!, normal[2]!) > roundingBound(8, size[v]!);
      if (seen && pose !== undefined) pose.back(v, [...normal], normal);
      const length: number = hypotBinary64(normal[0]!, normal[1]!, normal[2]!);
      for (let k: number = 0; k < 3; ++k) {
        shape.positions.push(shift[o + k]!);
        shape.normals.push(
          seen && length > 0 ? normal[k]! / length - normals[o + k]! : 0,
        );
      }
    }
    return shape;
  };
}
