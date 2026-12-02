import type { IAutoMovieConstructionJoin } from "@automovie/interface";

import type { AutoMovieHumanRootMerge } from "../AutoMovieHumanRootMerge";

/**
 * The end of f1's arm inside the trunk and its blend
 * (`AutoMovieHumanRootMerge`): carried back 8 mm from its first section, flush
 * with it behind and above and diving in front and under, and closed 24 mm
 * deeper. The chords, mm, go round from the front: 6 mm in the axilla, where
 * the two walls turn into each other, to 24 over the deltoid, where they run
 * on. ESTIMATE, as the digits' (`AutoMovieHumanF1DigitRoots`). The interior
 * rises above the lowest contact by one local rail chord. The chord share is an
 * F1 fit to the observed axillary clearance, not a population measurement.
 */
export const AutoMovieHumanF1ArmRoot: {
  readonly root: AutoMovieHumanRootMerge.IRoot;
  readonly chords: readonly number[];
  readonly columns: number;
  readonly rows: number;
  readonly layer: number;
  readonly interiorGuide: IAutoMovieConstructionJoin.IInteriorGuide;
} = {
  root: { station: 24, reach: [0.96, 0.95, 1, 0.94], bury: 24 },
  chords: [18, 8, 6, 8, 14, 20, 24, 22],
  columns: 384,
  rows: 24,
  layer: 2,
  interiorGuide: { direction: [0, 1, 0], chordShare: 1 },
};
