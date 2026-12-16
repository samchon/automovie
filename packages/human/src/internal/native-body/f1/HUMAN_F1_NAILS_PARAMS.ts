import { HUMAN_F1_NAIL_PLATE } from "../../digit/f1-nails-data/HUMAN_F1_NAIL_PLATE";
import { createHumanF1FingernailRow } from "../../digit/f1-nails-data/createHumanF1FingernailRow";
import { createHumanF1ToenailRow } from "../../digit/f1-nails-data/createHumanF1ToenailRow";
import type { IHumanDigitNailsParams } from "../../limbs/nails/IHumanDigitNailsParams";

/**
 * Pure F1 experimental specimen parameter preset for constructing all ten
 * one-side digit nails (`buildHumanDigitNail` / `buildHumanDigitNails`).
 *
 * Provenance and maturity:
 * - Fingernail width/DIP-breadth, crown radius/width, and width/length aspect
 *   (`0.91`) (`Source`): Jung JW et al., Arch Plast Surg 2015;42(6):753-760,
 *   Table 1 (150 Korean women; female cohort selected for F1).
 * - Fingernail thicknesses I–V (`0.48, 0.47, 0.47, 0.45, 0.42 mm`) (`Source`):
 *   Bellinato F et al., Arch Dermatol Res 2023;315(3):593-600 (ultrasound).
 * - Hallux thickness (`0.60 mm`) (`Source`): López Ripado O et al., Clin Anat
 *   2024;37(3):366-374, Table 3 (38 women, left hallux ultrasound mean).
 * - Lateral wrap bounds (`0.40` fingers, `0.343` hallux, `0.317` lesser toes)
 *   (`Source`): Ha GU et al., J Dermatol 2024;51(8):1117-1119.
 * - Toenail width/breadth and aspect proportions (`Source`): MakeHuman HM08
 *   (`MPFB2` `toenails` vertex group, young average female base mesh).
 *   The second toe matrix and nail bed in Palomo-Lopez et al., Diagnostics
 *   2020, 10(3), 147 exclude parts of the visible plate. They cannot determine
 *   the full plate aspect ratio.
 * - `fold: 0.46 mm`, `lunula: 1`, lesser-toe thickness `0.46 mm`, and
 *   `chordMm: 0.23 mm` (`ESTIMATE`): provisional geometric estimates pending
 *   primary healthy-fold and lesser-toe ultrasound measurements.
 * - `rollPriorSpreadRad: 0.145` (~8.3 deg) and `solver.skinFitRmsMm: 0.17 mm`
 *   (`Own`): single-specimen RMS nail-roll spread and distal tip-section fit
 *   residual measured on F1; provisional until multi-subject calibration
 *   replaces them.
 */
export const HUMAN_F1_NAILS_PARAMS: IHumanDigitNailsParams = {
  rows: [
    createHumanF1FingernailRow("finger.thumb", "thumb.distal", 13.2 / 18.8, 9.6 / 13.2, 0.48),
    createHumanF1FingernailRow("finger.index", "index.distal", 11.1 / 15.4, 7.4 / 11.1, 0.47),
    createHumanF1FingernailRow("finger.middle", "middle.distal", 11.5 / 15.1, 7.3 / 11.5, 0.47),
    createHumanF1FingernailRow("finger.ring", "ring.distal", 10.7 / 14.4, 6.8 / 10.7, 0.45),
    createHumanF1FingernailRow("finger.pinky", "pinky.distal", 8.8 / 12.0, 5.2 / 8.8, 0.42),
    createHumanF1ToenailRow("toe.big", "bigtoe.distal", 0.58, 0.81, 0.6, 0.343),
    createHumanF1ToenailRow(
      "toe.index",
      "indextoe.distal",
      0.66,
      0.87,
      HUMAN_F1_NAIL_PLATE,
      0.317,
    ),
    createHumanF1ToenailRow(
      "toe.middle",
      "middletoe.distal",
      0.66,
      1.05,
      HUMAN_F1_NAIL_PLATE,
      0.317,
    ),
    createHumanF1ToenailRow(
      "toe.ring",
      "ringtoe.distal",
      0.63,
      1.03,
      HUMAN_F1_NAIL_PLATE,
      0.317,
    ),
    createHumanF1ToenailRow(
      "toe.little",
      "littletoe.distal",
      0.52,
      0.81,
      HUMAN_F1_NAIL_PLATE,
      0.317,
    ),
  ],
  chordMm: 0.23,
  rollPriorSpreadRad: 0.145,
  skinSampling: {
    stationStepMm: 0.25,
    phaseSamples: 360,
    beforeJointMm: 3,
  },
  solver: {
    skinFitRmsMm: 0.17,
    netCellPerRampHalf: 0.5,
    bedDepthOverFold: 0,
    rampHalfOverFold: 2,
    ringSamples: 180,
    bedFrameStations: 9,
  },
};
