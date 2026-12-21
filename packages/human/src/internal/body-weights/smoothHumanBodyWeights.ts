import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";

/**
 * Smooth transferred weights around the vertices that had no match.
 *
 * This is `smooth` of the skin weight transfer of Abdrashitov et al. 2023
 * (rin-23/RobustSkinWeightsTransferCode a60263c, `src/utils.py`, MIT) with its
 * ten steps at strength 0.2. From each unmatched vertex a search along the
 * edges reaches the vertices within `limit` of it. Each step then moves the
 * reached rows, one after another in vertex order, a fifth of the way to the
 * mean of their neighbours' current rows.
 *
 * Seam copies are one vertex. An anchored row, which the source has no
 * counterpart for, feeds its neighbours and keeps its own value.
 *
 * @param input The skin, with a row for every vertex that is not anchored.
 * @param missing First seam copies that had no match, ascending.
 * @param limit Reach of the search around an unmatched vertex, metres.
 */
export function smoothHumanBodyWeights(
  input: IHumanBodyWeightBinding,
  missing: readonly number[],
  limit: number,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): void {
  if (missing.length === 0) return;
  const start: number = onSubStage === undefined ? 0 : performance.now();
  const { positions, indices, coincident, rows } = input;
  const vertexCount: number = coincident.length;
  const { starts, neighbours } = listNeighbours(indices, coincident);

  const reached: Uint8Array = new Uint8Array(vertexCount);
  for (const v of missing) reached[v] = 1;
  const stack: number[] = [];
  for (const seed of missing) {
    const x: number = positions[3 * seed]!;
    const y: number = positions[3 * seed + 1]!;
    const z: number = positions[3 * seed + 2]!;
    stack.push(seed);
    while (stack.length !== 0) {
      const v: number = stack.pop()!;
      for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
        const n: number = neighbours[k]!;
        if (
          reached[n] === 1 ||
          Math.hypot(
            x - positions[3 * n]!,
            y - positions[3 * n + 1]!,
            z - positions[3 * n + 2]!,
          ) >= limit
        )
          continue;
        reached[n] = 1;
        stack.push(n);
      }
    }
  }

  // Number the moving rows first, then the rows they read.
  const rowOf: Int32Array = new Int32Array(vertexCount).fill(-1);
  const members: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v)
    if (reached[v] === 1 && rows.starts[v]! >= 0 && starts[v] !== starts[v + 1])
      rowOf[v] = members.push(v) - 1;
  const moving: number = members.length;
  for (let i: number = 0; i < moving; ++i) {
    const v: number = members[i]!;
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
      const n: number = neighbours[k]!;
      if (rowOf[n] === -1) rowOf[n] = members.push(n) - 1;
    }
  }
  const width: number = input.palette.length;
  const words: number = (width + 31) >>> 5;
  const values: Float64Array = new Float64Array(members.length * width);
  const rowMask: Uint32Array = new Uint32Array(members.length * words);
  for (let i: number = 0; i < members.length; ++i) {
    const v: number = members[i]!;
    const from: number = rows.starts[v]!;
    const base: number = i * width;
    const mBase: number = i * words;
    if (from >= 0) {
      const end: number = from + rows.counts[v]!;
      for (let k: number = from; k < end; ++k) {
        const slot: number = rows.slots[k]!;
        const w: number = rows.weights[k]!;
        values[base + slot] = w;
        if (w !== 0)
          rowMask[mBase + (slot >>> 5)] =
            (rowMask[mBase + (slot >>> 5)]! | (1 << (slot & 31))) >>> 0;
      }
    } else {
      for (let k: number = 4 * v; k < 4 * v + 4; ++k) {
        const w: number = input.weights[k]!;
        if (w === 0) continue;
        const slot: number = input.boneIndices[k]!;
        values[base + slot] = values[base + slot]! + w;
        rowMask[mBase + (slot >>> 5)] =
          (rowMask[mBase + (slot >>> 5)]! | (1 << (slot & 31))) >>> 0;
      }
    }
  }

  // Track each row's exact nonzero palette slots in a compact bitset (3 u32
  // words for 86 joints) so Gauss-Seidel updates visit only active joints per
  // neighbourhood while preserving bit-identical float64 addition order.
  const unionMask: Uint32Array = new Uint32Array(words);
  const unionSlots: Int32Array = new Int32Array(width);
  const next: Float64Array = new Float64Array(width);
  const keep: number = 1 - STRENGTH;
  for (let step: number = 0; step < STEPS; ++step)
    for (let i: number = 0; i < moving; ++i) {
      const v: number = members[i]!;
      const from: number = starts[v]!;
      const to: number = starts[v + 1]!;
      const mOwn: number = i * words;
      for (let w: number = 0; w < words; ++w)
        unionMask[w] = rowMask[mOwn + w]!;
      for (let k: number = from; k < to; ++k) {
        const mOther: number = rowOf[neighbours[k]!]! * words;
        for (let w: number = 0; w < words; ++w)
          unionMask[w] = (unionMask[w]! | rowMask[mOther + w]!) >>> 0;
      }
      let uCount: number = 0;
      for (let w: number = 0; w < words; ++w) {
        let bits: number = unionMask[w]!;
        rowMask[mOwn + w] = bits;
        const shift: number = w << 5;
        while (bits !== 0) {
          const lsb: number = bits & -bits;
          unionSlots[uCount++] = shift + (31 - Math.clz32(lsb));
          bits = (bits ^ lsb) >>> 0;
        }
      }
      const own: number = i * width;
      const scale: number = STRENGTH / (to - from);
      for (let c: number = 0; c < uCount; ++c)
        next[c] = keep * values[own + unionSlots[c]!]!;
      for (let k: number = from; k < to; ++k) {
        const other: number = rowOf[neighbours[k]!]! * width;
        for (let c: number = 0; c < uCount; ++c)
          next[c] = next[c]! + scale * values[other + unionSlots[c]!]!;
      }
      for (let c: number = 0; c < uCount; ++c)
        values[own + unionSlots[c]!] = next[c]!;
    }

  const used: Int32Array = new Int32Array(width);
  for (let i: number = 0; i < moving; ++i) {
    let count: number = 0;
    let sum: number = 0;
    const row: Float64Array = values.subarray(i * width, (i + 1) * width);
    const mOwn: number = i * words;
    for (let w: number = 0; w < words; ++w) {
      let bits: number = rowMask[mOwn + w]!;
      const shift: number = w << 5;
      while (bits !== 0) {
        const lsb: number = bits & -bits;
        const j: number = shift + (31 - Math.clz32(lsb));
        bits = (bits ^ lsb) >>> 0;
        const val: number = row[j]!;
        if (val > 0) {
          used[count++] = j;
          sum += val;
        }
      }
    }
    appendHumanBodyWeightDenseRow(rows, members[i]!, used, count, row, sum);
  }
  if (onSubStage !== undefined)
    onSubStage({
      stage: "bodyTransfer",
      subStage: "smooth",
      milliseconds: performance.now() - start,
      counts: { smoothedVertices: moving, readVertices: members.length },
    });
}

/** `num_smooth_iter_steps` of the source. */
const STEPS: number = 10;
/** `smooth_alpha` of the source. */
const STRENGTH: number = 0.2;

/** Each first seam copy's neighbours once and ascending, as libigl's `adjacency_list`. */
function listNeighbours(
  indices: ArrayLike<number>,
  coincident: Int32Array,
): { starts: Int32Array; neighbours: Int32Array } {
  const count: number = coincident.length;
  const degrees: Int32Array = new Int32Array(count + 1);
  const ends: Int32Array = new Int32Array(2 * indices.length);
  let length: number = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = coincident[indices[i]!]!;
    const b: number = coincident[indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
    if (a === b) continue;
    ends[length++] = a;
    ends[length++] = b;
    degrees[a + 1] = degrees[a + 1]! + 1;
    degrees[b + 1] = degrees[b + 1]! + 1;
  }
  for (let v: number = 0; v < count; ++v)
    degrees[v + 1] = degrees[v + 1]! + degrees[v]!;
  const cursor: Int32Array = degrees.slice(0, count);
  const all: Int32Array = new Int32Array(length);
  for (let i: number = 0; i < length; ++i) {
    const v: number = ends[i]!;
    all[cursor[v]!] = ends[i ^ 1]!;
    cursor[v] = cursor[v]! + 1;
  }
  const starts: Int32Array = new Int32Array(count + 1);
  let written: number = 0;
  for (let v: number = 0; v < count; ++v) {
    const begin: number = degrees[v]!;
    const end: number = degrees[v + 1]!;
    const own: Int32Array = all.subarray(begin, end);
    if (own.length > 1) own.sort();
    for (let k: number = 0; k < own.length; ++k)
      if (k === 0 || own[k] !== own[k - 1]) all[written++] = own[k]!;
    starts[v + 1] = written;
  }
  return { starts, neighbours: all.subarray(0, written) };
}
