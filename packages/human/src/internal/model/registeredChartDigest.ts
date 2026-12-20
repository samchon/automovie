import { AutoMovieGeometryDefaultJointAxes, AutoMovieGeometryHumanoidJointAxes } from "@automovie/geometry";

import { HUMAN_ARM_PRIOR_PRIOR } from "../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { HUMAN_BODY_ANATOMY_BMI } from "../body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_BMI";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "../body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_MEAN_AGE";
import { HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT";
import { HUMAN_REFERENCE_OUTLINES_FOOT } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_FOOT";
import { HUMAN_REFERENCE_OUTLINES_FOREARM } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_FOREARM";
import { HUMAN_REFERENCE_OUTLINES_GLUTEAL_FOOTPRINT } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_GLUTEAL_FOOTPRINT";
import { HUMAN_REFERENCE_OUTLINES_PALM } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_PALM";
import { HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT";
import { HUMAN_REFERENCE_OUTLINES_SHIN_UPPER_LID } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_SHIN_UPPER_LID";
import { HUMAN_REFERENCE_OUTLINES_THIGH_SPLIT } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_THIGH_SPLIT";
import { HUMAN_REFERENCE_OUTLINES_TRUNK } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_TRUNK";
import { HUMAN_REFERENCE_OUTLINES_UPPER_ARM } from "../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_UPPER_ARM";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head/head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { HUMAN_NECK_PRIOR_PRIOR } from "../neck/neck-prior/HUMAN_NECK_PRIOR_PRIOR";
import { digestSkinArgument } from "../skin-rig/archive/digestSkinArgument";
import { humanJointAxes } from "./humanJointAxes";

let digest: string | undefined;

// Registered construction starts before lofting. The archive's rig tables
// alone cannot identify a different outline or anatomical prior.
export function registeredChartDigest(): string {
  digest ??= digestSkinArgument({
    axes: [...humanJointAxes()],
    AutoMovieGeometryDefaultJointAxes,
    AutoMovieGeometryHumanoidJointAxes,
    humanEyeGlobeDimensions,
    HUMAN_ARM_PRIOR_PRIOR,
    HUMAN_BODY_ANATOMY_BMI,
    HUMAN_BODY_ANATOMY_MEAN_AGE,
    HUMAN_FOOT_PRIOR_PRIOR,
    HUMAN_HEAD_PRIOR_PRIOR,
    HUMAN_NECK_PRIOR_PRIOR,
    HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT,
    HUMAN_REFERENCE_OUTLINES_FOOT,
    HUMAN_REFERENCE_OUTLINES_FOREARM,
    HUMAN_REFERENCE_OUTLINES_GLUTEAL_FOOTPRINT,
    HUMAN_REFERENCE_OUTLINES_PALM,
    HUMAN_REFERENCE_OUTLINES_SHANK_SPLIT,
    HUMAN_REFERENCE_OUTLINES_SHIN_UPPER_LID,
    HUMAN_REFERENCE_OUTLINES_THIGH_SPLIT,
    HUMAN_REFERENCE_OUTLINES_TRUNK,
    HUMAN_REFERENCE_OUTLINES_UPPER_ARM,
  });
  return digest;
}
