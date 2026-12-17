import type { IHumanBodyConstructionParams } from "../construction-params/IHumanBodyConstructionParams";
import { HUMAN_F1_ARM_ROOT_CHORDS_PARAMS } from "./HUMAN_F1_ARM_ROOT_CHORDS_PARAMS";

/**
 * Arm blend and sampling observations for the neutral control.
 * The fold fill marks the anterior crease beside the traced loop seed.
 * ESTIMATE: fitted to this control only. The buried section belongs to the
 * neutral arm, separately from these settings for joining it to the trunk.
 */
export const HUMAN_F1_ARM_ROOT_PARAMS: IHumanBodyConstructionParams["armRoot"] = {
  chords: HUMAN_F1_ARM_ROOT_CHORDS_PARAMS,
  foldFill: { stationShare: 0.51, phase: 0.085, radiusMm: 12 },
  columns: 384,
  rows: 24,
  layer: 2,
};
