import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  const level: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    AutoMovieEngineSolidVector.scale(frame.along, Math.cos(spread)),
    AutoMovieEngineSolidVector.scale(frame.across, Math.sin(spread)),
  );
  return AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(level, Math.cos(flexion)),
      AutoMovieEngineSolidVector.scale(frame.palmar, Math.sin(flexion)),
    ),
  );
}
