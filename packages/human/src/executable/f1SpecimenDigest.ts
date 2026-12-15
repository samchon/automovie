import { AutoMovieHumanF1NativeCalibration } from "../internal/native-body/f1/AutoMovieHumanF1NativeCalibration";
import { AutoMovieHumanF1ArmEnd } from "../internal/native-body/f1/AutoMovieHumanF1ArmEnd";
import { AutoMovieHumanF1ArmRoot } from "../internal/native-body/f1/AutoMovieHumanF1ArmRoot";
import { AutoMovieHumanF1DigitRoots } from "../internal/native-body/f1/AutoMovieHumanF1DigitRoots";
import { AutoMovieHumanF1DigitTipDomes } from "../internal/native-body/f1/AutoMovieHumanF1DigitTipDomes";
import { HUMAN_F1_ARMSCYE_PARAMS } from "../internal/native-body/f1/HUMAN_F1_ARMSCYE_PARAMS";
import { HUMAN_F1_ARM_ROOT_CHORDS_PARAMS } from "../internal/native-body/f1/HUMAN_F1_ARM_ROOT_CHORDS_PARAMS";
import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../internal/native-body/f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import { HUMAN_F1_CROTCH_SPLIT_PARAMS } from "../internal/native-body/f1/HUMAN_F1_CROTCH_SPLIT_PARAMS";
import { HUMAN_F1_NAILS_PARAMS } from "../internal/native-body/f1/HUMAN_F1_NAILS_PARAMS";
import { HUMAN_F1_NEUTRAL_SHOULDER_PARAMS } from "../internal/native-body/f1/HUMAN_F1_NEUTRAL_SHOULDER_PARAMS";
import { HUMAN_F1_NEUTRAL_THUMB_PARAMS } from "../internal/native-body/f1/HUMAN_F1_NEUTRAL_THUMB_PARAMS";
import { HUMAN_F1_THIGH_SEPARATION_PARAMS } from "../internal/native-body/f1/HUMAN_F1_THIGH_SEPARATION_PARAMS";
import { HUMAN_F1_TRUNK_CENTRE_PARAMS } from "../internal/native-body/f1/HUMAN_F1_TRUNK_CENTRE_PARAMS";
import { HUMAN_F1_TRUNK_LENGTH_PARAMS } from "../internal/native-body/f1/HUMAN_F1_TRUNK_LENGTH_PARAMS";
import { HUMAN_F1_AURICLE_PARAMS } from "../internal/head/HUMAN_F1_AURICLE_PARAMS";
import { HUMAN_F1_EYE_PARAMS } from "../internal/head/HUMAN_F1_EYE_PARAMS";
import { HUMAN_F1_MOUTH_PARAMS } from "../internal/head/HUMAN_F1_MOUTH_PARAMS";
import { HUMAN_F1_NOSTRIL } from "../internal/head/HUMAN_F1_NOSTRIL";
import { HUMAN_F1_BODY } from "../internal/native-body/f1/HUMAN_F1_BODY";
import { HUMAN_F1_CROTCH } from "../internal/native-body/f1/HUMAN_F1_CROTCH";
import { HUMAN_F1_DIGITS } from "../internal/native-body/f1/HUMAN_F1_DIGITS";
import { HUMAN_F1_DIVIDE_REACH_PARAMS } from "../internal/native-body/f1/HUMAN_F1_DIVIDE_REACH_PARAMS";
import { HUMAN_F1_EAR_PORT } from "../internal/native-body/f1/HUMAN_F1_EAR_PORT";
import { HUMAN_F1_ENGINEERING_PARAMS } from "../internal/native-body/f1/HUMAN_F1_ENGINEERING_PARAMS";
import { HUMAN_F1_NATIVE_TAPE_PARAMS } from "../internal/native-body/f1/HUMAN_F1_NATIVE_TAPE_PARAMS";
import { HUMAN_F1_NEUTRAL_POSE_POLICY } from "../internal/native-body/f1/HUMAN_F1_NEUTRAL_POSE_POLICY";
import { HUMAN_F1_NOSE_RAILS_MM } from "../internal/native-body/f1/HUMAN_F1_NOSE_RAILS_MM";
import { HUMAN_F1_NOSTRIL_ADVANCE_PARAMS } from "../internal/native-body/f1/HUMAN_F1_NOSTRIL_ADVANCE_PARAMS";
import { HUMAN_F1_NOSTRIL_BLEND } from "../internal/native-body/f1/HUMAN_F1_NOSTRIL_BLEND";
import { HUMAN_F1_PLACING_TABLE } from "../internal/native-body/f1/HUMAN_F1_PLACING_TABLE";
import { HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS } from "../internal/native-body/f1/HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS";
import { HUMAN_F1_SEGMENT_FRAME_PARAMS } from "../internal/native-body/f1/HUMAN_F1_SEGMENT_FRAME_PARAMS";
import { HUMAN_F1_SEGMENT_LENGTH_SPEC } from "../internal/native-body/f1/HUMAN_F1_SEGMENT_LENGTH_SPEC";
import { HUMAN_F1_ROOT_CONTROLS } from "../internal/root-attachment/f1-root-controls/HUMAN_F1_ROOT_CONTROLS";
import { HUMAN_F1_ROOT_RAILS_ARM } from "../internal/shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_ARM";
import { HUMAN_F1_ROOT_RAILS_LANDING } from "../internal/shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_LANDING";
import { HUMAN_F1_ROOT_RAILS_NOSE } from "../internal/shape-curves/f1-root-rails/HUMAN_F1_ROOT_RAILS_NOSE";
import { digestSkinArgument } from "../internal/skin-rig/archive/digestSkinArgument";

/**
 * Digest F1's pure native-body, head, eye, mouth, limb and root-control datum
 * tables so editing any specimen preset invalidates pre-realization archives
 * without importing F1 constants inside general skin-rig hashing.
 *
 * Computed lazily once over immutable module constants (following
 * `anny/src/anny/models/model_data.py`, `8f35dc2df1c4`, Apache-2.0) so warm
 * lookups never re-hash static preset tables.
 */
export function f1SpecimenDigest(): string {
  cachedDigest ??= digestSkinArgument({
    segmentLengths: HUMAN_F1_SEGMENT_LENGTH_SPEC,
    segmentFrames: HUMAN_F1_SEGMENT_FRAME_PARAMS,
    neutralPosePolicy: HUMAN_F1_NEUTRAL_POSE_POLICY,
    engineering: HUMAN_F1_ENGINEERING_PARAMS,
    crotch: HUMAN_F1_CROTCH,
    earPort: HUMAN_F1_EAR_PORT,
    nostrilBlend: HUMAN_F1_NOSTRIL_BLEND,
    eyeParams: HUMAN_F1_EYE_PARAMS,
    mouthParams: HUMAN_F1_MOUTH_PARAMS,
    auricleParams: HUMAN_F1_AURICLE_PARAMS,
    body: HUMAN_F1_BODY,
    digits: HUMAN_F1_DIGITS,
    nostril: HUMAN_F1_NOSTRIL,
    placing: HUMAN_F1_PLACING_TABLE,
    rootControls: HUMAN_F1_ROOT_CONTROLS,
    armEndMm: AutoMovieHumanF1ArmEnd.TO_MM,
    armRoot: AutoMovieHumanF1ArmRoot,
    digitRoots: AutoMovieHumanF1DigitRoots,
    digitTipDomes: AutoMovieHumanF1DigitTipDomes,
    nativeCalibration: {
      wall: AutoMovieHumanF1NativeCalibration.WALL,
      arm: AutoMovieHumanF1NativeCalibration.ARM,
      leg: AutoMovieHumanF1NativeCalibration.LEG,
      rail: AutoMovieHumanF1NativeCalibration.RAIL,
      extremities: AutoMovieHumanF1NativeCalibration.EXTREMITIES,
    },
    armscye: HUMAN_F1_ARMSCYE_PARAMS,
    armRootChords: HUMAN_F1_ARM_ROOT_CHORDS_PARAMS,
    breastProjection: HUMAN_F1_BREAST_PROJECTION_PARAMS,
    crotchSplit: HUMAN_F1_CROTCH_SPLIT_PARAMS,
    nails: HUMAN_F1_NAILS_PARAMS,
    neutralShoulder: HUMAN_F1_NEUTRAL_SHOULDER_PARAMS,
    neutralThumb: HUMAN_F1_NEUTRAL_THUMB_PARAMS,
    thighSeparation: HUMAN_F1_THIGH_SEPARATION_PARAMS,
    trunkCentre: HUMAN_F1_TRUNK_CENTRE_PARAMS,
    trunkLength: HUMAN_F1_TRUNK_LENGTH_PARAMS,
    rootRailsArm: HUMAN_F1_ROOT_RAILS_ARM,
    rootRailsLanding: HUMAN_F1_ROOT_RAILS_LANDING,
    rootRailsNose: HUMAN_F1_ROOT_RAILS_NOSE,
    noseRailsMm: HUMAN_F1_NOSE_RAILS_MM,
    divideReach: HUMAN_F1_DIVIDE_REACH_PARAMS,
    nativeTape: HUMAN_F1_NATIVE_TAPE_PARAMS,
    nostrilAdvance: HUMAN_F1_NOSTRIL_ADVANCE_PARAMS,
    projectionConstraint: HUMAN_F1_PROJECTION_CONSTRAINT_PARAMS,
  });
  return cachedDigest;
}

let cachedDigest: string | undefined;
