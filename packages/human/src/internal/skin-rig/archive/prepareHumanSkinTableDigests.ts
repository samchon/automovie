import { AutoMovieGeometryHumanoidRomOperations, AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryText } from "@automovie/geometry";
import { HUMAN_BODY_CORRECTIVES_SOMA } from "../../body-correctives/HUMAN_BODY_CORRECTIVES_SOMA";
import { HUMAN_TWIST_SEGMENTS } from "../../body-rig/HUMAN_TWIST_SEGMENTS";
import { HUMAN_BODY_WEIGHTS_SOMA } from "../../body-weights/HUMAN_BODY_WEIGHTS_SOMA";
import { HUMAN_EYE_TURN } from "../../eye-rig/HUMAN_EYE_TURN";
import { HUMAN_LID_LAW } from "../../eye-rig/HUMAN_LID_LAW";
import { HUMAN_LID_OUTER } from "../../eye-rig/HUMAN_LID_OUTER";
import { HUMAN_LID_RING } from "../../eye-rig/HUMAN_LID_RING";
import { HUMAN_FACE_UNITS_HM08 } from "../../face-units/HUMAN_FACE_UNITS_HM08";
import { HUMAN_MOUTH_ARCH_BETA } from "../../head/mouth-arch/HUMAN_MOUTH_ARCH_BETA";
import { HUMAN_MOUTH_PRIOR_ARCH_POWER } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_ARCH_POWER";
import { HUMAN_MOUTH_PRIOR_CROWN } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE";
import { HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_INTERMOLAR } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_INTERMOLAR";
import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_LIP_THICKNESS";
import { HUMAN_MOUTH_PRIOR_LOWER } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_LOWER";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT";
import { HUMAN_MOUTH_PRIOR_OVERBITE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_OVERBITE";
import { HUMAN_MOUTH_PRIOR_OVERJET } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_OVERJET";
import { HUMAN_MOUTH_PRIOR_PALATE_INDEX } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_PALATE_INDEX";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import { HUMAN_MOUTH_PRIOR_UPPER } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_PITCH } from "../../head/mouth/HUMAN_MOUTH_PITCH";
import { HUMAN_MOUTH_SAMPLES } from "../../head/mouth/HUMAN_MOUTH_SAMPLES";
import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import { HUMAN_EAR_FORM } from "../../profile-loft/face/HUMAN_EAR_FORM";
import { HUMAN_ANKLE_REACH } from "../../profile-loft/limb/HUMAN_ANKLE_REACH";
import { HUMAN_ARM_FORM } from "../../profile-loft/limb/HUMAN_ARM_FORM";
import { HUMAN_FINGER_FORMS } from "../../profile-loft/limb/HUMAN_FINGER_FORMS";
import { HUMAN_FOOT_FORM } from "../../profile-loft/limb/HUMAN_FOOT_FORM";
import { HUMAN_HEAD_FORM } from "../../profile-loft/limb/HUMAN_HEAD_FORM";
import { HUMAN_HEAD_REACH } from "../../profile-loft/limb/HUMAN_HEAD_REACH";
import { HUMAN_HEAD_SITES } from "../../profile-loft/limb/HUMAN_HEAD_SITES";
import { HUMAN_LEG_FORM } from "../../profile-loft/limb/HUMAN_LEG_FORM";
import { HUMAN_NAIL_BLUNT } from "../../profile-loft/limb/HUMAN_NAIL_BLUNT";
import { HUMAN_PALM_FORM } from "../../profile-loft/limb/HUMAN_PALM_FORM";
import { HUMAN_TOE_FORMS } from "../../profile-loft/limb/HUMAN_TOE_FORMS";
import { HUMAN_TRUNK_FORM } from "../../profile-loft/limb/HUMAN_TRUNK_FORM";
import { HUMAN_CONDYLE_LAW } from "../HUMAN_CONDYLE_LAW";
import { HUMAN_JAW_LAW } from "../HUMAN_JAW_LAW";
import { HUMAN_LIP_CLOSURE } from "../HUMAN_LIP_CLOSURE";
import { HUMAN_LIP_OPENING } from "../HUMAN_LIP_OPENING";
import { HUMAN_MOUTH_FLOOR } from "../HUMAN_MOUTH_FLOOR";
import { HUMAN_MOUTH_LINING_OWNERS } from "../HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SPOKEN_VISEMES } from "../HUMAN_SPOKEN_VISEMES";
import { HUMAN_TONGUE_LAW } from "../HUMAN_TONGUE_LAW";
import { HUMAN_VISEME_TONGUE_CONTACTS } from "../HUMAN_VISEME_TONGUE_CONTACTS";
import type { IHumanSkinTableSelection } from "./IHumanSkinTableSelection";
import { digestSkinArgument } from "./digestSkinArgument";

/**
 * Hash immutable source tables once, when a preparation first needs them.
 *
 * Only the construction key needs the forms of the body and the sources behind
 * the mouth and its detached pieces. A realized key already hashes the resulting anatomy
 * and mesh coordinates directly.
 */
export function prepareHumanSkinTableDigests(): (
  selection: IHumanSkinTableSelection,
) => readonly string[] {
  let headDigests: readonly string[] | undefined;
  let mouthClosedDigest: string | undefined;
  let contactRefinementDigest: string | undefined;
  let speechAndEyeDigests: readonly string[] | undefined;
  let lidDigests: readonly string[] | undefined;
  let bodyRigDigests: readonly string[] | undefined;
  let allDigests: readonly string[] | undefined;
  let constructionDigests: readonly string[] | undefined;

  return read;

  function read(selection: IHumanSkinTableSelection): readonly string[] {
    if (selection === "construction")
      return (constructionDigests ??= [
        ...read({
          tongueContact: true,
          contact: true,
          eyes: true,
        }),
        ...[
          HUMAN_MOUTH_ARCH_BETA,
          HUMAN_MOUTH_PITCH,
          HUMAN_MOUTH_PRIOR_ARCH_POWER,
          HUMAN_MOUTH_PRIOR_CROWN,
          HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE,
          HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE,
          HUMAN_MOUTH_PRIOR_GINGIVA,
          HUMAN_MOUTH_PRIOR_INTERMOLAR,
          HUMAN_MOUTH_PRIOR_LIP_THICKNESS,
          HUMAN_MOUTH_PRIOR_LOWER,
          HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT,
          HUMAN_MOUTH_PRIOR_OVERBITE,
          HUMAN_MOUTH_PRIOR_OVERJET,
          HUMAN_MOUTH_PRIOR_PALATE_INDEX,
          HUMAN_MOUTH_PRIOR_UPPER,
          HUMAN_SKIN_ASSEMBLY,
          HUMAN_EAR_FORM,
          HUMAN_ANKLE_REACH,
          HUMAN_ARM_FORM,
          HUMAN_FINGER_FORMS,
          HUMAN_FOOT_FORM,
          HUMAN_HEAD_FORM,
          HUMAN_HEAD_REACH,
          HUMAN_HEAD_SITES,
          HUMAN_LEG_FORM,
          HUMAN_NAIL_BLUNT,
          HUMAN_PALM_FORM,
          HUMAN_TOE_FORMS,
          HUMAN_TRUNK_FORM,
        ].map(digestSkinArgument),
      ]);
    if (selection.tongueContact && selection.contact && selection.eyes) {
      return (allDigests ??= [
        ...readHeadDigests(),
        readMouthClosedDigest(),
        readContactRefinementDigest(),
        ...readSpeechAndEyeDigests(),
        ...readLidDigests(),
        ...readBodyRigDigests(),
      ]);
    }
    return [
      ...readHeadDigests(),
      ...(selection.tongueContact ? [readMouthClosedDigest()] : []),
      ...(selection.contact ? [readContactRefinementDigest()] : []),
      ...readSpeechAndEyeDigests(),
      ...(selection.eyes ? readLidDigests() : []),
      ...readBodyRigDigests(),
    ];
  }

  function readHeadDigests(): readonly string[] {
    return (headDigests ??= [
      HUMAN_FACE_UNITS_HM08,
      HUMAN_JAW_LAW,
      HUMAN_CONDYLE_LAW,
      HUMAN_LIP_CLOSURE,
      HUMAN_LIP_OPENING,
      HUMAN_MOUTH_FLOOR,
      HUMAN_TONGUE_LAW,
      // deriveHumanTongueRig reads the resting sections even without a tongue mesh.
      HUMAN_MOUTH_PRIOR_TONGUE,
      // A face without a realized cut binds against the sampled mouth line.
      HUMAN_MOUTH_SAMPLES,
      // Speech limits lip compression even when the mesh has no oral lining.
      HUMAN_MOUTH_PRIOR_MUCOSA,
    ].map(digestSkinArgument));
  }

  function readMouthClosedDigest(): string {
    return (mouthClosedDigest ??= digestSkinArgument(HUMAN_MOUTH_CLOSED));
  }

  function readContactRefinementDigest(): string {
    return (contactRefinementDigest ??= digestSkinArgument(
      Tolerance.FILM_REFINEMENT,
    ));
  }

  function readSpeechAndEyeDigests(): readonly string[] {
    return (speechAndEyeDigests ??= [
      HUMAN_SPOKEN_VISEMES,
      HUMAN_VISEME_TONGUE_CONTACTS,
      [...HUMAN_MOUTH_LINING_OWNERS].sort(AutoMovieGeometryText.compareCodeUnits),
      HUMAN_EYE_TURN,
    ].map(digestSkinArgument));
  }

  function readLidDigests(): readonly string[] {
    return (lidDigests ??= [HUMAN_LID_LAW, HUMAN_LID_OUTER, HUMAN_LID_RING].map(
      digestSkinArgument,
    ));
  }

  function readBodyRigDigests(): readonly string[] {
    return (bodyRigDigests ??= [
      HUMAN_TWIST_SEGMENTS,
      HUMAN_BODY_WEIGHTS_SOMA,
      HUMAN_BODY_CORRECTIVES_SOMA,
      AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_ROM,
      AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_SUM_LIMITS,
      AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_FOLLOWS,
      AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_TURNS,
    ].map(digestSkinArgument));
  }
}
