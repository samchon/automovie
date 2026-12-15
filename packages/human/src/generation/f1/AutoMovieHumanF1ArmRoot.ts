import type { IHumanArmRootChordsResult } from "../../internal/limbs/arm-root-chords/IHumanArmRootChordsResult";
import { buildHumanArmRootChords } from "../../internal/limbs/arm-root-chords/buildHumanArmRootChords";
import type { AutoMovieHumanRootMerge } from "../anatomy/AutoMovieHumanRootMerge";
import { HUMAN_F1_ARM_ROOT_CHORDS_PARAMS } from "./HUMAN_F1_ARM_ROOT_CHORDS_PARAMS";

const REALIZED_CHORDS: IHumanArmRootChordsResult = buildHumanArmRootChords(
  HUMAN_F1_ARM_ROOT_CHORDS_PARAMS,
);

/**
 * The end of F1's arm inside the trunk and its G2 root-merge blend
 * (`AutoMovieHumanRootMerge`), delegated to the general parameterized
 * `buildHumanArmRootChords` builder with `HUMAN_F1_ARM_ROOT_CHORDS_PARAMS`.
 *
 * Provisional limitation (`ESTIMATE`): buried root offset (`station: 24`,
 * `bury: 24`), cardinal dive reaches, chord preset, and anterior fold-fill
 * datum (`stationShare: 0.51`, `phase: 0.085`, `radiusMm: 12`) are calibrated
 * on one experimental specimen.
 */
export const AutoMovieHumanF1ArmRoot: {
  readonly root: AutoMovieHumanRootMerge.IRoot;
  readonly chords: readonly number[];
  readonly hostChords: readonly number[];
  readonly foldFill: {
    readonly stationShare: number;
    readonly phase: number;
    readonly radiusMm: number;
  };
  readonly columns: number;
  readonly rows: number;
  readonly layer: number;
} = {
  root: { station: 24, reach: [0.96, 0.95, 1, 0.94], bury: 24 },
  chords: REALIZED_CHORDS.chords,
  hostChords: REALIZED_CHORDS.hostChords,
  // The anterior crease sits just past the seed of the arm's traced loop.
  // Hold the skin surrounding the crease while fairing its short return.
  foldFill: { stationShare: 0.51, phase: 0.085, radiusMm: 12 },
  columns: 384,
  rows: 24,
  layer: 2,
};
