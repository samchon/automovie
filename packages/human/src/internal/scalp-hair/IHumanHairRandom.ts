/** Replayable stream of one follicle or lock. */
export interface IHumanHairRandom {
  /** Next draw, at least zero and below one. */
  readonly next: () => number;

  /** Next draw between minus one and one. */
  readonly signed: () => number;

  /** Advance by a whole number of draws without returning their values. */
  readonly advance: (count: number) => void;

  /** Current state, which opens a further stream. */
  readonly key: () => number;
}
