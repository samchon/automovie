import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** A hold as one of its two groups meets it. */
export interface ILevelHold {
  /** Its index among the holds of the call. */
  readonly number: number;

  /** Number of the relation. */
  readonly relation: number;

  /** 1 where its force acts on this group, and -1 where the opposite one does. */
  readonly side: 1 | -1;

  /** Where it is, in world axes. */
  readonly at: IAutoMovieStagedCurve;

  /** Whether it passes a moment too. */
  readonly turns: boolean;

  /** Greatest force, newtons, or `null` without a limit. */
  readonly most: number | null;

  /** Whether its force is 0 at its begin and at its end. */
  readonly fades: readonly [begin: boolean, end: boolean];
}
