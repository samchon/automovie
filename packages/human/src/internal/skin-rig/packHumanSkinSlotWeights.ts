import type { IHumanSkinSlotTables } from "./IHumanSkinSlotTables";

/**
 * Sparsemax-project, truncate and normalize one vertex's slot-indexed skin
 * weights into `slots` (4 or 8) packed outputs with zero heap allocations.
 *
 * Executes the exact Martins & Astudillo (2016) Proposition 1 projection
 * (`projectHumanSkinWeights`) and mirror-aware packing
 * (`packHumanSkinWeights` / `truncateAndNormalizeWeights`) directly over
 * `accumulated[used[0..usedCount-1]]`. Clears every touched slot of
 * `accumulated` before returning.
 */
export function packHumanSkinSlotWeights(
  accumulated: Float64Array,
  used: Int32Array,
  usedCount: number,
  slots: 4 | 8,
  tables: IHumanSkinSlotTables,
  largest: Float64Array,
  entrySlots: Int32Array,
  entryWeights: Float64Array,
  outBoneIndices: number[],
  outWeights: number[],
  outOff: number,
): void {
  const { mirrorSlot, nameRank, fallbackSlot }: IHumanSkinSlotTables = tables;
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
    if (cutoff > 0 && spread > 0) {
      let nextCount: number = 0;
      for (let i: number = 0; i < activeCount; ++i) {
        const weight: number = entryWeights[i]!;
        if (weight > cutoff) {
          entrySlots[nextCount] = entrySlots[i]!;
          entryWeights[nextCount] = (weight - cutoff) / spread;
          ++nextCount;
        }
      }
      activeCount = nextCount;
    }
  }

  // Filter > 1e-9 and sum totalAll, matching packHumanSkinWeights.
  let entryCount: number = 0;
  let totalAll: number = 0;
  for (let i: number = 0; i < activeCount; ++i) {
    const w: number = entryWeights[i]!;
    if (w > 1e-9) {
      entrySlots[entryCount] = entrySlots[i]!;
      entryWeights[entryCount] = w;
      totalAll += w;
      ++entryCount;
    }
  }
  if (entryCount === 0 || totalAll <= 1e-12) {
    for (let k: number = 0; k < slots; ++k) {
      outBoneIndices[outOff + k] = fallbackSlot;
      outWeights[outOff + k] = k === 0 ? 1 : 0;
    }
    return;
  }

  // Insertion sort by weight descending, then precomputed localeCompare rank ascending.
  for (let i: number = 1; i < entryCount; ++i) {
    const s: number = entrySlots[i]!;
    const w: number = entryWeights[i]!;
    const r: number = nameRank[s]!;
    let j: number = i - 1;
    while (
      j >= 0 &&
      (entryWeights[j]! < w ||
        (entryWeights[j] === w && nameRank[entrySlots[j]!]! > r))
    ) {
      entrySlots[j + 1] = entrySlots[j]!;
      entryWeights[j + 1] = entryWeights[j]!;
      --j;
    }
    entrySlots[j + 1] = s;
    entryWeights[j + 1] = w;
  }

  let keptCount: number = entryCount < slots ? entryCount : slots;
  // Drop symmetric pairs tied across the slot cut.
  while (keptCount > 1 && entryCount > slots) {
    const jointSlot: number = entrySlots[keptCount - 1]!;
    const w: number = entryWeights[keptCount - 1]!;
    const other: number = mirrorSlot[jointSlot]!;
    let tied: boolean = false;
    if (other !== jointSlot) {
      const limit: number = 1e-12 * w;
      for (let i: number = slots; i < entryCount; ++i) {
        if (
          entrySlots[i] === other &&
          Math.abs(entryWeights[i]! - w) <= limit
        ) {
          tied = true;
          break;
        }
      }
    }
    if (!tied) break;
    --keptCount;
  }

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
