import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanBodyRowBinding } from "./IHumanBodyRowBinding";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";

/**
 * Smooth transferred rows around the vertices that had no match.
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
 * Rows stay sparse, so the cost follows the entries and not the number of
 * columns, which is every moved template vertex for displacements.
 *
 * @param input The skin, with a row for every vertex that is not anchored.
 * @param missing First seam copies that had no match, ascending.
 * @param limit Reach of the search around an unmatched vertex, metres.
 */
export function smoothHumanBodyWeights(
  input: IHumanBodyRowBinding,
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
  for (let i: number = 0; i < missing.length; ++i) reached[missing[i]!] = 1;
  const stack: Int32Array = new Int32Array(vertexCount);
  for (const seed of missing) {
    const x: number = positions[3 * seed]!;
    const y: number = positions[3 * seed + 1]!;
    const z: number = positions[3 * seed + 2]!;
    let top: number = 1;
    stack[0] = seed;
    while (top !== 0) {
      const v: number = stack[--top]!;
      for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
        const n: number = neighbours[k]!;
        if (reached[n] === 1) continue;
        const distance: number = Math.hypot(
          x - positions[3 * n]!,
          y - positions[3 * n + 1]!,
          z - positions[3 * n + 2]!,
        );
        if (distance >= limit) continue;
        reached[n] = 1;
        stack[top++] = n;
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
  const nearStarts: Int32Array = new Int32Array(moving + 1);
  const near: number[] = [];
  for (let i: number = 0; i < moving; ++i) {
    const v: number = members[i]!;
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
      const n: number = neighbours[k]!;
      if (rowOf[n] === -1) rowOf[n] = members.push(n) - 1;
      near.push(rowOf[n]!);
    }
    nearStarts[i + 1] = near.length;
  }

  const width: number = input.palette.length;
  // The skin stores shares in steps of 1 / 65535. Entries up to this bound add
  // up to at most half a step in a whole row, so they cannot reach the skin,
  // yet each would travel ten rings outward and widen every row there.
  const negligible: number = 1 / (2 * 65535 * width);
  const accumulated: Float64Array = new Float64Array(width);
  const used: Int32Array = new Int32Array(width);
  let count: number = 0;
  function add(slot: number, share: number): void {
    if (share === 0) return;
    if (accumulated[slot] === 0) used[count++] = slot;
    accumulated[slot] = accumulated[slot]! + share;
  }

  // Each row's latest entries, appended in turn and compacted when full.
  const at: Int32Array = new Int32Array(members.length);
  const lengths: Int32Array = new Int32Array(members.length);
  let slots: Int32Array = new Int32Array(8 * members.length);
  let shares: Float64Array = new Float64Array(slots.length);
  let length: number = 0;
  function replace(row: number, floor: number): void {
    if (length + count > slots.length) compact(count);
    const from: number = length;
    for (let c: number = 0; c < count; ++c) {
      const slot: number = used[c]!;
      const share: number = accumulated[slot]!;
      accumulated[slot] = 0;
      if (share <= floor) continue;
      slots[length] = slot;
      shares[length++] = share;
    }
    at[row] = from;
    lengths[row] = length - from;
    count = 0;
  }
  function compact(extra: number): void {
    const live: number = lengths.reduce(
      (sum: number, x: number): number => sum + x,
      0,
    );
    const capacity: number = Math.max(slots.length, 4 * (live + extra));
    const nextSlots: Int32Array = new Int32Array(capacity);
    const nextShares: Float64Array = new Float64Array(capacity);
    length = 0;
    for (let row: number = 0; row < members.length; ++row) {
      const from: number = at[row]!;
      nextSlots.set(slots.subarray(from, from + lengths[row]!), length);
      nextShares.set(shares.subarray(from, from + lengths[row]!), length);
      at[row] = length;
      length += lengths[row]!;
    }
    slots = nextSlots;
    shares = nextShares;
  }

  members.forEach((v: number, row: number): void => {
    const from: number = rows.starts[v]!;
    if (from >= 0)
      for (let k: number = from; k < from + rows.counts[v]!; ++k)
        add(rows.slots[k]!, rows.weights[k]!);
    else
      for (let k: number = 4 * v; k < 4 * v + 4; ++k)
        add(input.boneIndices[k]!, input.weights[k]!);
    replace(row, from >= 0 ? negligible : 0);
  });
  for (let step: number = 0; step < STEPS; ++step)
    for (let row: number = 0; row < moving; ++row) {
      scale(row, 1 - STRENGTH);
      const end: number = nearStarts[row + 1]!;
      const share: number = STRENGTH / (end - nearStarts[row]!);
      for (let k: number = nearStarts[row]!; k < end; ++k)
        scale(near[k]!, share);
      // All steps together leave out no more than the first cut did.
      replace(row, negligible / STEPS);
    }

  for (let row: number = 0; row < moving; ++row) {
    scale(row, 1);
    let sum: number = 0;
    for (let c: number = 0; c < count; ++c) sum += accumulated[used[c]!]!;
    appendHumanBodyWeightDenseRow(
      rows,
      members[row]!,
      used,
      count,
      accumulated,
      sum,
    );
    for (let c: number = 0; c < count; ++c) accumulated[used[c]!] = 0;
    count = 0;
  }
  if (onSubStage !== undefined)
    onSubStage({
      stage: "bodyTransfer",
      subStage: "smooth",
      milliseconds: performance.now() - start,
      counts: { smoothedVertices: moving, readVertices: members.length },
    });

  /** Add one row's entries, scaled, to the accumulated one. */
  function scale(row: number, factor: number): void {
    const end: number = at[row]! + lengths[row]!;
    for (let k: number = at[row]!; k < end; ++k) {
      const slot: number = slots[k]!;
      const before: number = accumulated[slot]!;
      if (before === 0) used[count++] = slot;
      accumulated[slot] = before + factor * shares[k]!;
    }
  }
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
  const cursor: Int32Array = new Int32Array(count + 1);
  const ends: Int32Array = new Int32Array(2 * indices.length);
  let length: number = 0;
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = coincident[indices[i]!]!;
    const b: number = coincident[indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
    if (a === b) continue;
    ends[length++] = a;
    ends[length++] = b;
    cursor[a + 1] = cursor[a + 1]! + 1;
    cursor[b + 1] = cursor[b + 1]! + 1;
  }
  for (let v: number = 0; v < count; ++v)
    cursor[v + 1] = cursor[v + 1]! + cursor[v]!;
  const begins: Int32Array = cursor.slice();
  const all: Int32Array = new Int32Array(length);
  for (let i: number = 0; i < length; i += 2) {
    const a: number = ends[i]!;
    const b: number = ends[i + 1]!;
    all[cursor[a]!] = b;
    cursor[a] = cursor[a]! + 1;
    all[cursor[b]!] = a;
    cursor[b] = cursor[b]! + 1;
  }
  const starts: Int32Array = new Int32Array(count + 1);
  let written: number = 0;
  for (let v: number = 0; v < count; ++v) {
    let last: number = -1;
    for (const n of all.subarray(begins[v]!, begins[v + 1]!).sort()) {
      if (n === last) continue;
      all[written++] = n;
      last = n;
    }
    starts[v + 1] = written;
  }
  return { starts, neighbours: all.subarray(0, written) };
}
