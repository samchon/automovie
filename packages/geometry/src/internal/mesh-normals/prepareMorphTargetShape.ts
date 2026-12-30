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
 *   moves. The caller owns and clears the shifts. An optional fourth argument
 *   locates each shift in a packed buffer by triple index. A vertex without a
 *   slot has zero shift, including neighbours shaded for a moved triangle.
 */
export function prepareMorphTargetShape(mesh: {
  positions: ArrayLike<number>;
  normals: ArrayLike<number>;
  indices: ArrayLike<number>;
}): (
  shift: Float64Array,
  moved: readonly number[],
  pose?: IMorphTargetPose,
  slot?: (vertex: number) => number | undefined,
) => IMorphTargetShape {
  const { positions, normals }: typeof mesh = mesh;
  const indices: Uint32Array = Uint32Array.from(mesh.indices);
  const count: number = positions.length / 3;
  // The triangles round vertex v are fan[start[v]] to fan[start[v + 1]].
  const start: Int32Array = new Int32Array(count + 1);
  for (let k: number = 0; k < indices.length; ++k) ++start[indices[k]! + 1]!;
  for (let v: number = 0; v < count; ++v) start[v + 1]! += start[v]!;
  const next: Int32Array = start.slice(0, count);
  const fan: Int32Array = new Int32Array(indices.length);
  for (let k: number = 0; k < indices.length; ++k)
    fan[next[indices[k]!]!++] = Math.floor(k / 3);

  // Targets overlap without moving identical sets. Expand each requested
  // vertex's fan once, retaining the first visit order of its corners.
  const offset: Int32Array = next.fill(-1);
  const seenBy: Int32Array = new Int32Array(count).fill(-1);
  const corners: number[] = [];
  function support(m: number): number {
    if (offset[m]! >= 0) return offset[m]!;
    const first: number = corners.length;
    for (let q: number = start[m]!; q < start[m + 1]!; ++q)
      for (let k: number = 0; k < 3; ++k) {
        const v: number = indices[3 * fan[q]! + k]!;
        if (seenBy[v] === m) continue;
        seenBy[v] = m;
        corners.push(v);
      }
    corners.push(-1);
    offset[m] = first;
    return first;
  }

  // A pose callback can request another target on the same topology.
  interface IScratch {
    call: number;
    turned: Int32Array;
    placed: Int32Array;
    taken: Int32Array;
    place: Float64Array;
    sum: Float64Array;
    size: Float64Array;
    out: number[];
    inBuf: number[];
    ordered: Uint32Array;
    slots?: (number | undefined)[];
  }
  const idle: IScratch[] = [];
  function scratch(): IScratch {
    return {
      call: 0,
      turned: new Int32Array(count),
      placed: new Int32Array(count),
      taken: new Int32Array(indices.length / 3),
      place: new Float64Array(3 * count),
      sum: new Float64Array(3 * count),
      size: new Float64Array(count),
      out: [0, 0, 0],
      inBuf: [0, 0, 0],
      ordered: new Uint32Array(Math.ceil(count / 32)),
    };
  }

  return (
    shift: Float64Array,
    moved: readonly number[],
    pose?: IMorphTargetPose,
    slot?: (vertex: number) => number | undefined,
  ): IMorphTargetShape => {
    if (!moved.length) return { indices: [], positions: [], normals: [] };
    const work: IScratch = idle.pop() ?? scratch();
    try {
      return evaluate(work, shift, moved, pose, slot);
    } finally {
      idle.push(work);
    }
  };

  function evaluate(
    work: IScratch,
    shift: Float64Array,
    moved: readonly number[],
    pose?: IMorphTargetPose,
    slot?: (vertex: number) => number | undefined,
  ): IMorphTargetShape {
    const { turned, placed, taken, place, sum, size, out, inBuf }: IScratch =
      work;
    // Restart before two calls can have the same 32-bit visit stamp.
    if (work.call === 0x7fffffff) {
      turned.fill(0);
      placed.fill(0);
      taken.fill(0);
      work.call = 0;
    }
    const call: number = ++work.call;
    const vertices: number[] = [];
    for (const m of moved)
      for (let j: number = support(m); corners[j] !== -1; ++j) {
        const v: number = corners[j]!;
        if (turned[v] === call) continue;
        turned[v] = call;
        vertices.push(v);
        size[v] = 0;
        sum[3 * v + 2] = 0;
        sum[3 * v + 1] = 0;
        sum[3 * v] = 0;
      }

    // The pose supplies complete points. Otherwise remember just the occupied
    // output slots encountered while laying the incident triangles.
    const packed = slot && !pose
      ? work.slots ??= new Array<number | undefined>(count)
      : undefined;

    /** The offset of a vertex's place, laid once in a call. */
    function lay(v: number): number {
      const o: number = 3 * v;
      if (placed[v] === call) return o;
      placed[v] = call;
      if (pose) {
        pose.at(v, out);
        for (let k: number = 0; k < 3; ++k) place[o + k] = out[k]!;
      } else if (slot) {
        const row = slot(v);
        packed![v] = row;
        for (let k = 0; k < 3; ++k)
          place[o + k] = positions[o + k]! + (row === undefined ? 0 : shift[3 * row + k]!);
      } else
        for (let k: number = o; k < o + 3; ++k)
          place[k] = positions[k]! + shift[k]!;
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
        const u2: number = ux * ux + uy * uy + uz * uz;
        const v2: number = vx * vx + vy * vy + vz * vz;
        const uv2: number = u2 * v2;
        const reach: number =
          uv2 > 1e-260 && uv2 < 1e300
            ? Math.sqrt(uv2)
            : hypotBinary64(ux, uy, uz) * hypotBinary64(vx, vy, vz);
        for (let k: number = 0; k < 3; ++k) {
          const w: number = indices[3 * t + k]!;
          if (turned[w] !== call) continue;
          sum[3 * w]! += nx;
          sum[3 * w + 1]! += ny;
          sum[3 * w + 2]! += nz;
          size[w]! += reach;
        }
      }

    // Preserve first-visit order through every pose read and sum. Only
    // the final arrays use mesh order. A dense support can enumerate its
    // bits in at most one word read per corner. For distant islands keep
    // the work local to the listed corners.
    const { ordered } = work;
    let first = ordered.length;
    let last = -1;
    for (const v of vertices) {
      const word = v >>> 5;
      first = Math.min(first, word);
      last = Math.max(last, word);
    }
    if (last - first + 1 > vertices.length)
      vertices.sort((a, b) => a - b);
    else {
      for (const v of vertices) ordered[v >>> 5]! |= 1 << (v & 31);
      let cursor = 0;
      for (let i = first; i <= last; ++i) {
        let bits = ordered[i]!;
        ordered[i] = 0;
        while (bits) {
          vertices[cursor++] = i * 32 + 31 - Math.clz32(bits & -bits);
          bits &= bits - 1;
        }
      }
    }
    const shape: IMorphTargetShape = {
      indices: vertices,
      positions: new Array<number>(3 * vertices.length),
      normals: new Array<number>(3 * vertices.length),
    };
    let write: number = 0;
    for (const v of vertices) {
      const o: number = 3 * v;
      out[0] = sum[o]!;
      out[1] = sum[o + 1]!;
      out[2] = sum[o + 2]!;
      let length: number = hypotBinary64(out[0]!, out[1]!, out[2]!);
      const seen: boolean = length > roundingBound(8, size[v]!);
      if (seen && pose !== undefined) {
        inBuf[0] = out[0]!;
        inBuf[1] = out[1]!;
        inBuf[2] = out[2]!;
        pose.back(v, inBuf, out);
        length = hypotBinary64(out[0]!, out[1]!, out[2]!);
      }
      const row = !slot ? v : packed ? packed[v] : slot(v);
      for (let k: number = 0; k < 3; ++k, ++write) {
        shape.positions[write] = row === undefined ? 0 : shift[3 * row + k]!;
        shape.normals[write] =
          seen && length > 0 ? out[k]! / length - normals[o + k]! : 0;
      }
    }
    return shape;
  }
}
