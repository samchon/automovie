/**
 * Reusable flat slot-indexed weight accumulator for one vertex.
 */
export interface IHumanBodyWeightSlotScratch {
  /** Accumulated weight per slot (`0` for untouched slots). */
  values: Float64Array;
  /** Touched slot indices in first-seen order (`used[0..count-1]`). */
  used: Int32Array;
  /** Active number of entries in `used`. */
  count: number;
}
