/**
 * Prepared uniform-ring evaluator over one `IAutoMovieLoftChain` and fixed
 * circumferential phase count.
 */
export interface IHumanSplineRingSampler {
  /**
   * Sample all `phaseCount` uniform world points `(2 * pi * j / phaseCount)`
   * at `station` into a fresh `Float64Array(3 * phaseCount)`.
   *
   * When `existingCoarse` and a positive integer `stride` are supplied (for
   * power-of-two refinement such as `192 = 2 * 96`), copies every `stride`-th
   * phase verbatim from `existingCoarse` and evaluates only the remaining
   * phases.
   */
  sample(
    station: number,
    existingCoarse?: Float64Array,
    stride?: number,
  ): Float64Array;
}
