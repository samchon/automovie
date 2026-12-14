import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandFingerPosture,
  IAutoMovieHumanHandFrame,
} from "@automovie/interface";

import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * A finger's proximal phalanx: turned from the hand's axis across the hand
 * by the posture's spread, then toward the palm by its flexion.
 */
export function humanHandJointsProximal(
  index: number,
  frame: IAutoMovieHumanHandFrame,
): AutoMovieVector3Tuple {
  const posture: IAutoMovieHumanHandFingerPosture =
    HUMAN_ARM_PRIOR_PRIOR.hand.posture;
  const spread: number = (posture.spread[index - 1]! * Math.PI) / 180;
  const flexion: number = (posture.proximal[index - 1]! * Math.PI) / 180;
  const level: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    AutoMovieCoreSolidVector.scale(frame.along, Math.cos(spread)),
    AutoMovieCoreSolidVector.scale(frame.across, Math.sin(spread)),
  );
  return AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(level, Math.cos(flexion)),
      AutoMovieCoreSolidVector.scale(frame.palmar, Math.sin(flexion)),
    ),
  );
}
