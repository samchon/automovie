/** What of the staging and its times is the same for two looks at it. */
export interface ILookLikeness {
  /**
   * The second up to which both have the same moments and phases, and every statement on the given bodies
   * says the same. `Infinity` where that is so throughout.
   */
  readonly until: (bodies: readonly number[]) => number;

  /** Seconds at which only one of both movements goes from one piece to the next. */
  readonly cuts: readonly number[];

  /** Whether the statement with a number, and each one that it names, says the same. */
  readonly says: (statement: number) => boolean;

  /** Whether every moment that the statement with a number names comes at the same second. */
  readonly times: (statement: number) => boolean;

  /** Whether the body with a number is the same. */
  readonly body: (body: number) => boolean;

  /**
   * Statement index in the previous look matching `statement` in the current look,
   * or `-1` when unmatched. Absent, identity (counts matched).
   */
  readonly oldStatement?: (statement: number) => number;

  /** Current number of a contact or holder from the previous look, or -1 if missing. */
  readonly currentStatement?: (statement: number) => number;

  /**
   * Phase index in the previous look matching `phase` in the current look,
   * or `-1` when unmatched. Absent, identity (counts matched).
   */
  readonly oldPhase?: (phase: number) => number;
}
