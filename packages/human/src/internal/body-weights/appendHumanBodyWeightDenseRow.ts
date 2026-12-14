import type { IHumanBodyWeightDenseRows } from "./IHumanBodyWeightDenseRows";

/**
 * Append one normalized dense body weight row for `vertex` into flat CSR
 * storage from reusable slot-indexed scratch arrays.
 */
export function appendHumanBodyWeightDenseRow(
  csr: IHumanBodyWeightDenseRows,
  vertex: number,
  usedSlots: Int32Array,
  usedCount: number,
  values: Float64Array,
  sum: number,
): void {
  const start: number = csr.length;
  let written: number = 0;
  if (sum > 0) {
    const need: number = start + usedCount;
    if (need > csr.slots.length) {
      let nextCapacity: number = csr.slots.length > 0 ? csr.slots.length : 16;
      while (nextCapacity < need) nextCapacity *= 2;
      const nextSlots: Int32Array = new Int32Array(nextCapacity);
      nextSlots.set(csr.slots.subarray(0, start));
      csr.slots = nextSlots;
      const nextWeights: Float64Array = new Float64Array(nextCapacity);
      nextWeights.set(csr.weights.subarray(0, start));
      csr.weights = nextWeights;
    }
    for (let i: number = 0; i < usedCount; ++i) {
      const slot: number = usedSlots[i]!;
      const weight: number = values[slot]!;
      if (weight <= 0) continue;
      const at: number = start + written;
      csr.slots[at] = slot;
      csr.weights[at] = weight / sum;
      ++written;
    }
  }
  csr.starts[vertex] = start;
  csr.counts[vertex] = written;
  csr.length = start + written;
}
