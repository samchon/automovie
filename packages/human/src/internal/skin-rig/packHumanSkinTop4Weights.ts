import type { IHumanSkinSlotTables } from "./IHumanSkinSlotTables";

/**
 * Truncate and normalize one vertex's slot-indexed skin weights to four
 * influences with zero heap allocations, clearing every touched accumulator
 * slot before returning the discarded weight mass.
 *
 * Matches `truncateAndNormalizeWeights` (without mirror tie-dropping) bit for
 * bit, using precomputed code-unit name ranks from `tables` instead of
 * per-vertex array boxing and string comparisons.
 */
export function packHumanSkinTop4Weights(
  accumulated: Float64Array,
  used: Int32Array,
  usedCount: number,
  tables: IHumanSkinSlotTables,
  entrySlots: Int32Array,
  entryWeights: Float64Array,
  outBoneIndices: number[],
  outWeights: number[],
  outOff: number,
): number {
  const { nameRank, fallbackSlot }: IHumanSkinSlotTables = tables;
  let entryCount: number = 0;
  let totalAll: number = 0;
  for (let i: number = 0; i < usedCount; ++i) {
    const slot: number = used[i]!;
    const w: number = accumulated[slot]!;
    accumulated[slot] = 0;
    if (w > 1e-9) {
      entrySlots[entryCount] = slot;
      entryWeights[entryCount] = w;
      totalAll += w;
      ++entryCount;
    }
  }
  if (entryCount === 0 || totalAll <= 1e-12) {
    outBoneIndices[outOff] = fallbackSlot;
    outBoneIndices[outOff + 1] = fallbackSlot;
    outBoneIndices[outOff + 2] = fallbackSlot;
    outBoneIndices[outOff + 3] = fallbackSlot;
    outWeights[outOff] = 1;
    outWeights[outOff + 1] = 0;
    outWeights[outOff + 2] = 0;
    outWeights[outOff + 3] = 0;
    return 0;
  }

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

  const keptCount: number = entryCount < 4 ? entryCount : 4;
  let keptSum: number = 0;
  for (let k: number = 0; k < keptCount; ++k) keptSum += entryWeights[k]!;
  const discardedMass: number = Math.max(0, (totalAll - keptSum) / totalAll);

  const primary: number = entrySlots[0]!;
  const w0: number = keptCount === 1 ? 1 : entryWeights[0]! / keptSum;
  const w1: number = keptCount > 1 ? entryWeights[1]! / keptSum : 0;
  const w2: number = keptCount > 2 ? entryWeights[2]! / keptSum : 0;
  // Keep unused padding slots strictly zero so IEEE-754 rounding residue
  // (e.g. 2^-54 at 0.5 / (0.5 - 2^-54) crossovers) never leaks into slot 3.
  const w3: number = keptCount === 4 ? Math.max(0, 1 - w0 - w1 - w2) : 0;
  outBoneIndices[outOff] = primary;
  outBoneIndices[outOff + 1] = keptCount > 1 ? entrySlots[1]! : primary;
  outBoneIndices[outOff + 2] = keptCount > 2 ? entrySlots[2]! : primary;
  outBoneIndices[outOff + 3] = keptCount > 3 ? entrySlots[3]! : primary;
  outWeights[outOff] = w0;
  outWeights[outOff + 1] = w1;
  outWeights[outOff + 2] = w2;
  outWeights[outOff + 3] = w3;
  return discardedMass;
}
