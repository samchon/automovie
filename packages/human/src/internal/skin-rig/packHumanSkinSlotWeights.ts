/**
 * Sparsemax-project, truncate and normalize one vertex's slot-indexed skin
 * weights into `slots` (4 or 8) packed outputs with zero heap allocations.
 *
 * Executes the exact projection of Martins and Astudillo, "From Softmax to
 * Sparsemax" (ICML 2016), Proposition 1, directly over
 * `accumulated[used[0..usedCount-1]]`. Clears every touched slot of
 * `accumulated` before returning. The projection takes the first weight beyond
 * the slots from all of them when any excess remains. If the whole leading
 * group ties across the cut, keep the first slots in palette order so the
 * row retains unit mass. Other ties at the cut leave together.
 * Without any weight, nothing is written.
 */
export function packHumanSkinSlotWeights(
  accumulated: Float64Array,
  used: Int32Array,
  usedCount: number,
  slots: 4 | 8,
  largest: Float64Array,
  entrySlots: Int32Array,
  entryWeights: Float64Array,
  outBoneIndices: number[],
  outWeights: number[],
  outOff: number,
): void {
  // Compact strictly positive active slots and apply sparsemax when > slots.
  let activeCount: number = 0;
  for (let i: number = 0; i < usedCount; ++i) {
    const slot: number = used[i]!;
    const w: number = accumulated[slot]!;
    accumulated[slot] = 0;
    if (w > 0) {
      entrySlots[activeCount] = slot;
      entryWeights[activeCount] = w;
      ++activeCount;
    }
  }
  if (activeCount > slots) {
    largest.fill(0, 0, slots + 1);
    for (let i: number = 0; i < activeCount; ++i) {
      const weight: number = entryWeights[i]!;
      if (weight <= largest[slots]!) continue;
      let at: number = slots;
      while (at > 0 && largest[at - 1]! < weight) {
        largest[at] = largest[at - 1]!;
        --at;
      }
      largest[at] = weight;
    }
    const cutoff: number = largest[slots]!;
    const spread: number = largest[0]! - cutoff;
    if (cutoff > 0 && spread >= 0) {
      // At a tie for first there is no excess to scale. Unit scores give exact
      // quarters or eighths without accumulating the rounded common score.
      const tied: boolean = spread === 0;
      if (tied && cutoff <= MIN_WEIGHT) return;
      let nextCount: number = 0;
      for (let i: number = 0; i < activeCount; ++i) {
        const weight: number = entryWeights[i]!;
        if (weight > cutoff || (tied && weight === cutoff)) {
          entrySlots[nextCount] = entrySlots[i]!;
          entryWeights[nextCount] = tied ? 1 : (weight - cutoff) / spread;
          ++nextCount;
        }
      }
      activeCount = nextCount;
    }
  }

  // Drop negligible scores before normalization.
  let entryCount: number = 0;
  let totalAll: number = 0;
  for (let i: number = 0; i < activeCount; ++i) {
    const w: number = entryWeights[i]!;
    if (w > MIN_WEIGHT) {
      entrySlots[entryCount] = entrySlots[i]!;
      entryWeights[entryCount] = w;
      totalAll += w;
      ++entryCount;
    }
  }
  if (entryCount === 0 || totalAll <= 1e-12) return;

  // Only the leading slots matter, ordered by weight descending, then slot ascending.
  for (let i: number = 1; i < entryCount; ++i) {
    const s: number = entrySlots[i]!;
    const w: number = entryWeights[i]!;
    let j: number = Math.min(i, slots) - 1;
    while (
      j >= 0 &&
      (entryWeights[j]! < w ||
        (entryWeights[j] === w && entrySlots[j]! > s))
    ) {
      entrySlots[j + 1] = entrySlots[j]!;
      entryWeights[j + 1] = entryWeights[j]!;
      --j;
    }
    entrySlots[j + 1] = s;
    entryWeights[j + 1] = w;
  }

  const keptCount: number = entryCount < slots ? entryCount : slots;
  let keptSum: number = 0;
  for (let k: number = 0; k < keptCount; ++k) keptSum += entryWeights[k]!;
  const primary: number = entrySlots[0]!;
  let prefixSum: number = 0;
  for (let k: number = 0; k < slots; ++k) {
    if (k < keptCount - 1) {
      outBoneIndices[outOff + k] = entrySlots[k]!;
      const normalized: number = entryWeights[k]! / keptSum;
      outWeights[outOff + k] = normalized;
      prefixSum += normalized;
    } else if (k === keptCount - 1) {
      outBoneIndices[outOff + k] = entrySlots[k]!;
      outWeights[outOff + k] = Math.max(0, 1 - prefixSum);
    } else {
      outBoneIndices[outOff + k] = primary;
      outWeights[outOff + k] = 0;
    }
  }
}

/** The existing cutoff for a score before normalization, also applied to a tied row. */
const MIN_WEIGHT: number = 1e-9;
