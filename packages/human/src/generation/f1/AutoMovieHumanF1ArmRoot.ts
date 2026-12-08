import type { IHumanArmRootChordsParams } from "../../internal/limbs/arm-root-chords/IHumanArmRootChordsParams";
import type { IHumanArmRootChordsResult } from "../../internal/limbs/arm-root-chords/IHumanArmRootChordsResult";
import { buildHumanArmRootChords } from "../../internal/limbs/arm-root-chords/buildHumanArmRootChords";
import type { AutoMovieHumanRootMerge } from "../AutoMovieHumanRootMerge";

const TURN: number = 2 * Math.PI;

/**
 * Pure F1 experimental specimen preset for asymmetric axillary-fold and
 * upper-arm-return root-merge chord modulation (`buildHumanArmRootChords`).
 *
 * Provenance and maturity (`ESTIMATE`):
 * - Periodic 8-knot base chords (`[18, 8, 6, 8, 14, 20, 24, 22] mm`) transition
 *   from 6 mm in the tight axillary recess to 24 mm across the deltoid cap.
 * - Anterior axillary fold window (`centreRad = 2pi - 0.21`, `reachRad = 0.44`,
 *   `falloffRad = 0.34`) spreads trunk chords by `+36 %` into the chest wall
 *   while reducing arm chords by `-18 %`.
 * - Upper-arm return window (`centreRad = 0.22`, `reachRad = 0.62`,
 *   `falloffRad = 0.43`) reduces arm chords by `-19 %` to seat cleanly against
 *   the proximal humerus.
 * - Single-specimen `ESTIMATE` calibrated against matched F1 shoulder views;
 *   provisional until derived from population axillary-fascia geometry.
 */
export const HUMAN_F1_ARM_ROOT_CHORDS_PARAMS: IHumanArmRootChordsParams = {
  baseChordsMm: [18, 8, 6, 8, 14, 20, 24, 22],
  sampleCount: 32,
  foldWindow: {
    centreRad: TURN - 0.21,
    reachRad: 0.44,
    falloffRad: 0.34,
  },
  returnWindow: {
    centreRad: 0.22,
    reachRad: 0.62,
    falloffRad: 0.43,
  },
  armFoldAttenuation: 0.18,
  armReturnAttenuation: 0.19,
  trunkFoldExpansion: 0.36,
};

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
