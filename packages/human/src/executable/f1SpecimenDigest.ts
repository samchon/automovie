import { HUMAN_F1_CROTCH } from "../internal/native-body/f1/HUMAN_F1_CROTCH";
import { HUMAN_F1_EAR_PORT } from "../internal/native-body/f1/HUMAN_F1_EAR_PORT";
import { HUMAN_F1_ENGINEERING_PARAMS } from "../internal/native-body/f1/HUMAN_F1_ENGINEERING_PARAMS";
import { HUMAN_F1_NEUTRAL_POSE_POLICY } from "../internal/native-body/f1/HUMAN_F1_NEUTRAL_POSE_POLICY";
import { HUMAN_F1_NOSTRIL_BLEND } from "../internal/native-body/f1/HUMAN_F1_NOSTRIL_BLEND";
import { HUMAN_F1_SEGMENT_FRAME_PARAMS } from "../internal/native-body/f1/HUMAN_F1_SEGMENT_FRAME_PARAMS";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../internal/native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { digestSkinArgument } from "../internal/skin-rig/archive/digestSkinArgument";

/**
 * Digest F1's pure native-body datum and assembly tables so editing those
 * presets invalidates pre-realization archives without importing F1 constants
 * inside general skin-rig hashing.
 */
export function f1SpecimenDigest(): string {
  return digestSkinArgument({
    segmentLengths: HUMAN_F1_SEGMENT_LENGTH_SPEC,
    segmentFrames: HUMAN_F1_SEGMENT_FRAME_PARAMS,
    neutralPosePolicy: HUMAN_F1_NEUTRAL_POSE_POLICY,
    engineering: HUMAN_F1_ENGINEERING_PARAMS,
    crotch: HUMAN_F1_CROTCH,
    earPort: HUMAN_F1_EAR_PORT,
    nostrilBlend: HUMAN_F1_NOSTRIL_BLEND,
  });
}
