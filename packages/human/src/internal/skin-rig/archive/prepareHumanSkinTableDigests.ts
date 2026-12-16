import { AutoMovieCoreFilmTolerance, AutoMovieCoreText } from "@automovie/core";

import { HUMAN_BODY_DRIVERS_METAHUMAN } from "../../body-rig/HUMAN_BODY_DRIVERS_METAHUMAN";
import { HUMAN_BODY_HELPERS_METAHUMAN } from "../../body-rig/HUMAN_BODY_HELPERS_METAHUMAN";
import { HUMAN_BODY_WEIGHTS_METAHUMAN } from "../../body-rig/HUMAN_BODY_WEIGHTS_METAHUMAN";
import { HUMAN_BODY_WEIGHTS_HM08 } from "../../body-weights/HUMAN_BODY_WEIGHTS_HM08";
import { HUMAN_EYE_TURN } from "../../eye-rig/HUMAN_EYE_TURN";
import { HUMAN_LID_LAW } from "../../eye-rig/HUMAN_LID_LAW";
import { HUMAN_LID_OUTER } from "../../eye-rig/HUMAN_LID_OUTER";
import { HUMAN_FACE_UNITS_HM08 } from "../../face-units/HUMAN_FACE_UNITS_HM08";
import { HUMAN_MOUTH_ARCH_BETA } from "../../head/mouth-arch/HUMAN_MOUTH_ARCH_BETA";
import { HUMAN_CROWN_SAMPLES } from "../../head/mouth-construction/HUMAN_CROWN_SAMPLES";
import { HUMAN_MOUTH_ROUNDED_END } from "../../head/mouth-construction/HUMAN_MOUTH_ROUNDED_END";
import { HUMAN_MOUTH_PRIOR_ARCH_POWER } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_ARCH_POWER";
import { HUMAN_MOUTH_PRIOR_CAVITY } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_CAVITY";
import { HUMAN_MOUTH_PRIOR_CROWN } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import { HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE";
import { HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_PRIOR_INTERMOLAR } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_INTERMOLAR";
import { HUMAN_MOUTH_PRIOR_JAW_CENTRE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_JAW_CENTRE";
import { HUMAN_MOUTH_PRIOR_LIP_THICKNESS } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_LIP_THICKNESS";
import { HUMAN_MOUTH_PRIOR_LOWER } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_LOWER";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT";
import { HUMAN_MOUTH_PRIOR_OVERBITE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_OVERBITE";
import { HUMAN_MOUTH_PRIOR_OVERJET } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_OVERJET";
import { HUMAN_MOUTH_PRIOR_SAC } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_SAC";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import { HUMAN_MOUTH_PRIOR_UPPER } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_UPPER";
import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_PITCH } from "../../head/mouth/HUMAN_MOUTH_PITCH";
import { HUMAN_MOUTH_SAMPLES } from "../../head/mouth/HUMAN_MOUTH_SAMPLES";
import { HUMAN_JAW_METAHUMAN } from "../HUMAN_JAW_METAHUMAN";
import { HUMAN_MOUTH_LINING_OWNERS } from "../HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SPOKEN_VISEMES } from "../HUMAN_SPOKEN_VISEMES";
import { HUMAN_TONGUE_METAHUMAN } from "../HUMAN_TONGUE_METAHUMAN";
import { HUMAN_VISEME_TONGUE_CONTACTS } from "../HUMAN_VISEME_TONGUE_CONTACTS";
import type { IHumanSkinTableSelection } from "./IHumanSkinTableSelection";
import { digestSkinArgument } from "./digestSkinArgument";

/**
 * Hash immutable source tables once, when a preparation first needs them.
 *
 * Only the construction key needs the sources behind the mouth and its
 * detached pieces. A realized key already hashes the resulting anatomy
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
          bodyRig: true,
        }),
        ...[
          HUMAN_CROWN_SAMPLES,
          HUMAN_MOUTH_ARCH_BETA,
          HUMAN_MOUTH_PITCH,
          HUMAN_MOUTH_PRIOR_ARCH_POWER,
          HUMAN_MOUTH_PRIOR_CAVITY,
          HUMAN_MOUTH_PRIOR_CROWN,
          HUMAN_MOUTH_PRIOR_DISPLAY_FEMININE,
          HUMAN_MOUTH_PRIOR_DISPLAY_MASCULINE,
          HUMAN_MOUTH_PRIOR_GINGIVA,
          HUMAN_MOUTH_PRIOR_INTERMOLAR,
          HUMAN_MOUTH_PRIOR_JAW_CENTRE,
          HUMAN_MOUTH_PRIOR_LIP_THICKNESS,
          HUMAN_MOUTH_PRIOR_LOWER,
          HUMAN_MOUTH_PRIOR_OCCLUSAL_CANT,
          HUMAN_MOUTH_PRIOR_OVERBITE,
          HUMAN_MOUTH_PRIOR_OVERJET,
          HUMAN_MOUTH_PRIOR_SAC,
          HUMAN_MOUTH_PRIOR_UPPER,
        ].map(digestSkinArgument),
      ]);
    if (
      selection.tongueContact &&
      selection.contact &&
      selection.eyes &&
      selection.bodyRig
    ) {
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
      ...(selection.bodyRig ? readBodyRigDigests() : []),
    ];
  }

  function readHeadDigests(): readonly string[] {
    return (headDigests ??= [
      HUMAN_FACE_UNITS_HM08,
      HUMAN_JAW_METAHUMAN,
      HUMAN_TONGUE_METAHUMAN,
      // deriveHumanTongueRig reads the resting sections even without a tongue mesh.
      HUMAN_MOUTH_PRIOR_TONGUE,
      HUMAN_MOUTH_ROUNDED_END,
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
      AutoMovieCoreFilmTolerance.REFINEMENT,
    ));
  }

  function readSpeechAndEyeDigests(): readonly string[] {
    return (speechAndEyeDigests ??= [
      HUMAN_SPOKEN_VISEMES,
      HUMAN_VISEME_TONGUE_CONTACTS,
      [...HUMAN_MOUTH_LINING_OWNERS].sort(AutoMovieCoreText.compareCodeUnits),
      HUMAN_EYE_TURN,
    ].map(digestSkinArgument));
  }

  function readLidDigests(): readonly string[] {
    return (lidDigests ??= [HUMAN_LID_LAW, HUMAN_LID_OUTER].map(
      digestSkinArgument,
    ));
  }

  function readBodyRigDigests(): readonly string[] {
    return (bodyRigDigests ??= [
      HUMAN_BODY_DRIVERS_METAHUMAN,
      HUMAN_BODY_HELPERS_METAHUMAN,
      HUMAN_BODY_WEIGHTS_METAHUMAN,
      HUMAN_BODY_WEIGHTS_HM08,
    ].map(digestSkinArgument));
  }
}
