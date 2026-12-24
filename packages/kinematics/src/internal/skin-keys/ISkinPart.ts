/** One interval without a jump, as the choice of keys reads it. */
export interface ISkinPart {
  /** The numbers that move the skin at each step. Turns count in radians, so that a turn and a slide weigh alike. */
  readonly poses: readonly Float64Array[];

  /** The second of a step, or of a share of the way to the next one. */
  readonly secondOf: (pose: number) => number;

  /** The values of the staged rig there, read from inside the interval. */
  readonly valuesOf: (pose: number) => Float64Array;

  /** The same interval in steps of half the length. */
  readonly halve: () => ISkinPart;
}
