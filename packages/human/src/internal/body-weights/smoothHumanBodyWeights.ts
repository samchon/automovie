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
  const values: Float64Array = new Float64Array(members.length * width);
  members.forEach((v: number, i: number): void => {
    const from: number = rows.starts[v]!;
    if (from >= 0)
      for (let k: number = from; k < from + rows.counts[v]!; ++k)
        values[i * width + rows.slots[k]!] = rows.weights[k]!;
    else
      for (let k: number = 4 * v; k < 4 * v + 4; ++k) {
        const at: number = i * width + input.boneIndices[k]!;
        values[at] = values[at]! + input.weights[k]!;
      }
  });

  const next: Float64Array = new Float64Array(width);
  for (let step: number = 0; step < STEPS; ++step)
    for (let i: number = 0; i < moving; ++i) {
      const v: number = members[i]!;
      const from: number = starts[v]!;
      const to: number = starts[v + 1]!;
      const own: number = i * width;
      const scale: number = STRENGTH / (to - from);
      for (let j: number = 0; j < width; ++j)
        next[j] = (1 - STRENGTH) * values[own + j]!;
      for (let k: number = from; k < to; ++k) {
        const other: number = rowOf[neighbours[k]!]! * width;
        for (let j: number = 0; j < width; ++j)
          next[j] = next[j]! + scale * values[other + j]!;
      }
      values.set(next, own);
    }

  const used: Int32Array = new Int32Array(width);
  for (let i: number = 0; i < moving; ++i) {
    let count: number = 0;
    let sum: number = 0;
    const row: Float64Array = values.subarray(i * width, (i + 1) * width);
    for (let j: number = 0; j < width; ++j)
      if (row[j]! > 0) {
        used[count++] = j;
        sum += row[j]!;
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
    const own: Int32Array = all.slice(degrees[v]!, degrees[v + 1]!).sort();
    for (let k: number = 0; k < own.length; ++k)
      if (k === 0 || own[k] !== own[k - 1]) all[written++] = own[k]!;
    starts[v + 1] = written;
  }
  return { starts, neighbours: all.subarray(0, written) };
}
