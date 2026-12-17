import type { IHumanBodyWeightRows } from "./IHumanBodyWeightRows";

/**
 * Fold a template's rows onto fewer joints. The weights a vertex has on joints
 * of one fold add, as duplicate influences do in SOMA-X (01ab5b5), `soma/io.py`
 * `_load_rig_from_usd_stage`.
 *
 * @param rows The rows by the joints to fold.
 * @param folds For each of those joints, the one that takes its weights.
 */
export function foldHumanBodyWeightRows(
  rows: IHumanBodyWeightRows,
  folds: readonly number[],
): IHumanBodyWeightRows {
  const starts: Uint32Array = new Uint32Array(rows.starts.length);
  const slots: number[] = [];
  const weights: number[] = [];
  for (let v: number = 0; v + 1 < rows.starts.length; ++v) {
    const from: number = slots.length;
    for (let k: number = rows.starts[v]!; k < rows.starts[v + 1]!; ++k) {
      const slot: number = folds[rows.slots[k]!]!;
      let at: number = from;
      while (at < slots.length && slots[at] !== slot) ++at;
      if (at === slots.length) {
        slots.push(slot);
        weights.push(0);
      }
      weights[at] = weights[at]! + rows.weights[k]!;
    }
    starts[v + 1] = slots.length;
  }
  return {
    starts,
    slots: Uint8Array.from(slots),
    weights: Float32Array.from(weights),
  };
}
