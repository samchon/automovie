/** Literal score facts passed to a caller-supplied grace-note timing policy. */
export interface IGraceTimingContext {
  /** Ticks per quarter note of the score clock. */
  readonly ticks: number;

  /** Written tick onset of the grace run. */
  readonly onset: number;

  /** Number of sequential grace steps in this run at `onset`. */
  readonly runLength: number;

  /** Whether this grace step carries `slash="yes"`. */
  readonly slashed: boolean;

  /** Duration in ticks of the longest sounding note ending at `onset`, or 0. */
  readonly previousDuration: number;

  /** Duration in ticks of the longest sounding note starting at `onset`, or 0. */
  readonly followingDuration: number;

  /** Free gap in ticks before `onset` when no note ends at `onset`; else `previousDuration`. */
  readonly freeBefore: number;

  /** Whether a sounding note ends directly at `onset`. */
  readonly hasPreviousAtOnset: boolean;

  /** Seconds per quarter note at `onset`, or `null` when the score states no tempo. */
  readonly secondsPerQuarter: number | null;
}
