import { HUMAN_F1_DIGIT_ROOTS } from "../../digit/f1-digit-roots/HUMAN_F1_DIGIT_ROOTS";
import { HUMAN_F1_EYE_PARAMS } from "../../head/HUMAN_F1_EYE_PARAMS";
import { HUMAN_F1_MOUTH_PARAMS } from "../../head/HUMAN_F1_MOUTH_PARAMS";
import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import { HUMAN_F1_ARMPIT_DROP_MM } from "./HUMAN_F1_ARMPIT_DROP_MM";
import { HUMAN_F1_ARMPIT_ROUND_MM } from "./HUMAN_F1_ARMPIT_ROUND_MM";
import { HUMAN_F1_ARMPIT_SINK_MM } from "./HUMAN_F1_ARMPIT_SINK_MM";
import { HUMAN_F1_ARMSCYE_MARGIN_MM } from "./HUMAN_F1_ARMSCYE_MARGIN_MM";
import { HUMAN_F1_ARMSCYE_PARAMS } from "./HUMAN_F1_ARMSCYE_PARAMS";
import { HUMAN_F1_ARM_ROOT_PARAMS } from "./HUMAN_F1_ARM_ROOT_PARAMS";
import { HUMAN_F1_BREAST_CHEST_MM } from "./HUMAN_F1_BREAST_CHEST_MM";
import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "./HUMAN_F1_BREAST_PROJECTION_PARAMS";
import { HUMAN_F1_CROTCH_SPLIT_PARAMS } from "./HUMAN_F1_CROTCH_SPLIT_PARAMS";
import { HUMAN_F1_DRAWN_SHARE } from "./HUMAN_F1_DRAWN_SHARE";
import { HUMAN_F1_EAR_PORT } from "./HUMAN_F1_EAR_PORT";
import { HUMAN_F1_LAYER_MM } from "./HUMAN_F1_LAYER_MM";
import { HUMAN_F1_NAILS_PARAMS } from "./HUMAN_F1_NAILS_PARAMS";
import { HUMAN_F1_NOSE_COLUMNS } from "./HUMAN_F1_NOSE_COLUMNS";
import { HUMAN_F1_NOSE_MARGIN_MM } from "./HUMAN_F1_NOSE_MARGIN_MM";
import { HUMAN_F1_NOSE_SUBNASAL_MM } from "./HUMAN_F1_NOSE_SUBNASAL_MM";
import { HUMAN_F1_NOSTRIL_BLEND } from "./HUMAN_F1_NOSTRIL_BLEND";
import { HUMAN_F1_NOSTRIL_DRAW_IN_MM } from "./HUMAN_F1_NOSTRIL_DRAW_IN_MM";
import { HUMAN_F1_NOSTRIL_MOUTH_MM } from "./HUMAN_F1_NOSTRIL_MOUTH_MM";
import { HUMAN_F1_NOSTRIL_RIM_MM } from "./HUMAN_F1_NOSTRIL_RIM_MM";
import { HUMAN_F1_NOSTRIL_SPREAD_MM } from "./HUMAN_F1_NOSTRIL_SPREAD_MM";
import { HUMAN_F1_RAIL_MM } from "./HUMAN_F1_RAIL_MM";
import { HUMAN_F1_SHOULDER_COLUMNS } from "./HUMAN_F1_SHOULDER_COLUMNS";
import { HUMAN_F1_THIGH_SEPARATION_PARAMS } from "./HUMAN_F1_THIGH_SEPARATION_PARAMS";

/**
 * Pure F1 specimen construction, connection, and tessellation parameter preset
 * (`Own` / `ESTIMATE` single-specimen values documented in `f1-rules.md`).
 *
 * Provisional maturity: every scalar below is calibrated against F1's single
 * experimental geometry and serves as an injectable preset for general builders
 * rather than population ground truth.
 */
export const HUMAN_F1_CONSTRUCTION_PARAMS: IHumanBodyConstructionParams = {
  head: { eye: HUMAN_F1_EYE_PARAMS, mouth: HUMAN_F1_MOUTH_PARAMS },
  nails: HUMAN_F1_NAILS_PARAMS,
  digitRoots: HUMAN_F1_DIGIT_ROOTS,
  armRoot: HUMAN_F1_ARM_ROOT_PARAMS,
  thighSeparation: HUMAN_F1_THIGH_SEPARATION_PARAMS,
  crotch: HUMAN_F1_CROTCH_SPLIT_PARAMS,
  sampling: {
    layerMm: HUMAN_F1_LAYER_MM,
    webLayerMm: 1,
    groinStationMm: HUMAN_F1_CROTCH_SPLIT_PARAMS.groinFineStationMm,
    groinLayerMm: HUMAN_F1_CROTCH_SPLIT_PARAMS.groinLayerMm,
    crownStationMm: 860,
    trunkFaceLayers: [
      [690, 830, 1],
      [723, 757, 0.32],
      [785, 829, 0.36],
    ],
    trunkPhaseRad: 0.016,
    netLayerRows: {
      "leg.hollow.1": 18,
      "nose.under": 31,
      "auricle.height": 163,
    },
    nosePhaseRad: (4.2416 - 2.0416) / (39 - 3),
    digitLayerMm: 1,
    digitTurnRad: 0.1,
    digitPitchMm: 0.8,
    fingerBlendShare: 0.5,
    phaseTurnRad: { arm: 0.1, leg: 0.2 },
    breastLayerMm: 0.5,
    breastPitchMm: 1.5,
    fold: {
      sagitta: 0.15,
      least: 0.5,
      phases: 96,
      turn: 4,
      fine: 192,
      creases: [
        { family: "trunk", stations: [400, 490] },
        { family: "trunk", stations: [722, 758] },
      ],
    },
  },
  bands: {
    defaultBand: { count: 96, rows: 8 },
    thighColumns: HUMAN_F1_CROTCH_SPLIT_PARAMS.thighColumns,
    shoulderColumns: HUMAN_F1_SHOULDER_COLUMNS,
    noseColumns: HUMAN_F1_NOSE_COLUMNS,
    railMm: {
      ...HUMAN_F1_RAIL_MM,
      leg: HUMAN_F1_CROTCH_SPLIT_PARAMS.legRailMm,
    },
    // Own: wrist continuation band landing 10 mm into F1's hand family (448 -> 458 mm).
    wrist: { railMm: 10, count: 256, rows: 12 },
    earPort: HUMAN_F1_EAR_PORT,
    // ESTIMATE: 4 mm enclosure around a native shoulder contact that doubles back in arm chart.
    shoulderContactPortMarginMm: HUMAN_F1_ARMSCYE_PARAMS.contactPortMarginMm,
    // Own / ESTIMATE: 4 mm thin-plate fill over F1's mammary fan address (0.287 span, 1.9574 rad).
    breastFanFill: HUMAN_F1_BREAST_PROJECTION_PARAMS.fanFill,
    noseProfiles: [],
    // ESTIMATE: sill fade at 0.2 excess, full 0.5 mm rail retreat at 0.3 excess.
    nosePortRetreat: {
      sillFadeExcess: 0.2,
      fullRetreatExcess: 0.3,
      maxRetreatMm: 0.5,
    },
  },
  nostril: {
    rimMm: HUMAN_F1_NOSTRIL_RIM_MM,
    drawInMm: HUMAN_F1_NOSTRIL_DRAW_IN_MM,
    maxLeadShare: HUMAN_F1_DRAWN_SHARE,
    layerMm: 0.5,
    mouthStationMm: HUMAN_F1_NOSTRIL_MOUTH_MM,
    spreadMm: HUMAN_F1_NOSTRIL_SPREAD_MM,
    blend: HUMAN_F1_NOSTRIL_BLEND,
    searchSeed: { phase: 0, from: 0, to: 0.9 },
    tolerance: 1e-12,
    grazing: 0.05,
  },
  legacyPorts: {
    armscyeMarginMm: HUMAN_F1_ARMSCYE_MARGIN_MM,
    armpitDropMm: HUMAN_F1_ARMPIT_DROP_MM,
    armpitRoundMm: HUMAN_F1_ARMPIT_ROUND_MM,
    armpitSinkMm: HUMAN_F1_ARMPIT_SINK_MM,
    breastChestMm: HUMAN_F1_BREAST_CHEST_MM,
    noseMarginMm: HUMAN_F1_NOSE_MARGIN_MM,
    noseSubnasalMm: HUMAN_F1_NOSE_SUBNASAL_MM,
  },
};
