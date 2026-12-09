import type { IHumanArmRootChordsParams } from "../../internal/limbs/arm-root-chords/IHumanArmRootChordsParams";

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
