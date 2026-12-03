import type { AutoMovieHumanRootMerge } from "../AutoMovieHumanRootMerge";

/**
 * The end of f1's arm inside the trunk and its blend
 * (`AutoMovieHumanRootMerge`): carried back 8 mm from its first section, flush
 * with it behind and above and diving in front and under, and closed 24 mm
 * deeper. The chords, mm, go round from the front: 6 mm in the axilla, where
 * the two walls turn into each other, to 24 over the deltoid, where they run
 * on. ESTIMATE, as the digits' (`AutoMovieHumanF1DigitRoots`).
 */
export const AutoMovieHumanF1ArmRoot: IArmRoot = {
  root: { station: 24, reach: [0.96, 0.95, 1, 0.94], bury: 24 },
  chords: [18, 8, 6, 8, 14, 20, 24, 22],
  columns: 384,
  rows: 24,
  layer: 2,
};

/** The arm's root. */
interface IArmRoot {
  /** The arm's end inside the trunk, stations at the reference pose, mm. */
  readonly root: AutoMovieHumanRootMerge.IRoot;

  /** The blend's chords round the arm, mm. */
  readonly chords: readonly number[];

  /** Columns round the blend. */
  readonly columns: number;

  /** Rows of the blend from rail to rail. */
  readonly rows: number;

  /** Spacing of the arm's layers, mm. */
  readonly layer: number;
}
