import { AutoMovieCoreFilmTolerance, AutoMovieCoreText } from "@automovie/core";

import { HUMAN_BODY_DRIVERS_METAHUMAN } from "../../body-rig/HUMAN_BODY_DRIVERS_METAHUMAN";
import { HUMAN_BODY_HELPERS_METAHUMAN } from "../../body-rig/HUMAN_BODY_HELPERS_METAHUMAN";
import { HUMAN_BODY_WEIGHTS_METAHUMAN } from "../../body-rig/HUMAN_BODY_WEIGHTS_METAHUMAN";
import { HUMAN_BODY_WEIGHTS_HM08 } from "../../body-weights/HUMAN_BODY_WEIGHTS_HM08";
import { HUMAN_EYE_TURN } from "../../eye-rig/HUMAN_EYE_TURN";
import { HUMAN_LID_LAW } from "../../eye-rig/HUMAN_LID_LAW";
import { HUMAN_LID_OUTER } from "../../eye-rig/HUMAN_LID_OUTER";
import { HUMAN_FACE_UNITS_HM08 } from "../../face-units/HUMAN_FACE_UNITS_HM08";
import { HUMAN_MOUTH_ROUNDED_END } from "../../head/mouth-construction/HUMAN_MOUTH_ROUNDED_END";
import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";
import { HUMAN_MOUTH_PRIOR_TONGUE } from "../../head/mouth-prior/HUMAN_MOUTH_PRIOR_TONGUE";
import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_MOUTH_SAMPLES } from "../../head/mouth/HUMAN_MOUTH_SAMPLES";
import { HUMAN_JAW_METAHUMAN } from "../HUMAN_JAW_METAHUMAN";
import { HUMAN_MOUTH_LINING_OWNERS } from "../HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SPOKEN_VISEMES } from "../HUMAN_SPOKEN_VISEMES";
import { HUMAN_TONGUE_METAHUMAN } from "../HUMAN_TONGUE_METAHUMAN";
import { HUMAN_VISEME_TONGUE_CONTACTS } from "../HUMAN_VISEME_TONGUE_CONTACTS";
import type { IHumanSkinPreparationSpec } from "./IHumanSkinPreparationSpec";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestSkinArgument } from "./digestSkinArgument";

/**
 * Identify a preparation by the content of its pre-realization spec, before
 * construction runs. The realized mesh, frames, mouth anatomy, landmarks and
 * pieces all derive deterministically from the spec, so hashing the spec —
 * its parameter preset content, chords and static flags, the preparation
 * version, and every source data table preparation may read — invalidates
 * the published archive on any parameter, level-of-detail, chord, body-rig,
 * version or data-table change.
 *
 * Unlike the realized-input digest, the spec digest cannot know which tables
 * a derived mesh will make preparation read, so it covers every table
 * unconditionally: a table edit always invalidates, and no edit can ever
 * leave a stale archive validating.
 */
export function digestHumanSkinSpec(spec: IHumanSkinPreparationSpec): string {
  return digestSkinArgument({
    builder: "AutoMovieHumanPreparedSkin.prepareSpec",
    version: PREPARED_SKIN_VERSION,
    revision: spec.revision,
    skeletonId: spec.skeletonId,
    chord: spec.chord,
    chords: spec.chords,
    grid: spec.grid,
    piecesChord: spec.piecesChord,
    eyeGrid: spec.eyeGrid,
    mouthLod: spec.mouthLod,
    specimenDigest: spec.specimenDigest,
    // prepareHumanSkin reads bodyRig truthily, so every truthy value prepares
    // the same skin. Hash the normalized flag so equivalent inputs share one
    // identity and a false flag stops invalidating the cache.
    options: {
      method: spec.method,
      correctives: spec.correctives,
      contact: spec.contact,
      bodyRig: spec.bodyRig ? true : undefined,
      includeCoordinates: spec.includeCoordinates === false ? false : undefined,
    },
    construction: spec.construction,
    data: [
      HUMAN_FACE_UNITS_HM08,
      HUMAN_JAW_METAHUMAN,
      HUMAN_TONGUE_METAHUMAN,
      HUMAN_MOUTH_PRIOR_TONGUE,
      HUMAN_MOUTH_ROUNDED_END,
      HUMAN_MOUTH_SAMPLES,
      HUMAN_MOUTH_PRIOR_MUCOSA,
      HUMAN_MOUTH_CLOSED,
      AutoMovieCoreFilmTolerance.REFINEMENT,
      HUMAN_SPOKEN_VISEMES,
      HUMAN_VISEME_TONGUE_CONTACTS,
      [...HUMAN_MOUTH_LINING_OWNERS].sort(AutoMovieCoreText.compareCodeUnits),
      HUMAN_EYE_TURN,
      HUMAN_LID_LAW,
      HUMAN_LID_OUTER,
      HUMAN_BODY_DRIVERS_METAHUMAN,
      HUMAN_BODY_HELPERS_METAHUMAN,
      HUMAN_BODY_WEIGHTS_METAHUMAN,
      HUMAN_BODY_WEIGHTS_HM08,
    ].map(digestSkinArgument),
  });
}
