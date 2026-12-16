import { HUMAN_F1_NAIL_PLATE } from "../../digit/f1-nails-data/HUMAN_F1_NAIL_PLATE";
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
    {
      digit: "finger.thumb",
      segment: "thumb.distal",
      hand: true,
      proportions: {
        width: 13.2 / 18.8,
        aspect: 0.91,
        radius: 9.6 / 13.2,
        thickness: 0.48,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.4,
      },
    },
    {
      digit: "finger.index",
      segment: "index.distal",
      hand: true,
      proportions: {
        width: 11.1 / 15.4,
        aspect: 0.91,
        radius: 7.4 / 11.1,
        thickness: 0.47,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.4,
      },
    },
    {
      digit: "finger.middle",
      segment: "middle.distal",
      hand: true,
      proportions: {
        width: 11.5 / 15.1,
        aspect: 0.91,
        radius: 7.3 / 11.5,
        thickness: 0.47,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.4,
      },
    },
    {
      digit: "finger.ring",
      segment: "ring.distal",
      hand: true,
      proportions: {
        width: 10.7 / 14.4,
        aspect: 0.91,
        radius: 6.8 / 10.7,
        thickness: 0.45,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.4,
      },
    },
    {
      digit: "finger.pinky",
      segment: "pinky.distal",
      hand: true,
      proportions: {
        width: 8.8 / 12.0,
        aspect: 0.91,
        radius: 5.2 / 8.8,
        thickness: 0.42,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.4,
      },
    },
    {
      digit: "toe.big",
      segment: "bigtoe.distal",
      hand: false,
      proportions: {
        width: 0.58,
        aspect: 0.81,
        radius: null,
        thickness: 0.6,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.343,
      },
    },
    {
      digit: "toe.index",
      segment: "indextoe.distal",
      hand: false,
      proportions: {
        width: 0.66,
        aspect: 0.87,
        radius: null,
        thickness: HUMAN_F1_NAIL_PLATE,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.317,
      },
    },
    {
      digit: "toe.middle",
      segment: "middletoe.distal",
      hand: false,
      proportions: {
        width: 0.66,
        aspect: 1.05,
        radius: null,
        thickness: HUMAN_F1_NAIL_PLATE,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.317,
      },
    },
    {
      digit: "toe.ring",
      segment: "ringtoe.distal",
      hand: false,
      proportions: {
        width: 0.63,
        aspect: 1.03,
        radius: null,
        thickness: HUMAN_F1_NAIL_PLATE,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.317,
      },
    },
    {
      digit: "toe.little",
      segment: "littletoe.distal",
      hand: false,
      proportions: {
        width: 0.52,
        aspect: 0.81,
        radius: null,
        thickness: HUMAN_F1_NAIL_PLATE,
        fold: HUMAN_F1_NAIL_PLATE,
        lunula: 1,
        wrap: 0.317,
      },
    },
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
