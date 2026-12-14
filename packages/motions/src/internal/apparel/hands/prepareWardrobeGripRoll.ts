import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { ORIGIN } from "../../reference-frames/ORIGIN";
import { prepareWardrobeGrip } from "./prepareWardrobeGrip";

/**
 * Prepare the roll of a rounded grip around the actual hand contact while the
 * model aligns.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The roll for a posture, the desired grip, the roll's `ratio` and
 * the grip as displayed, if known.
 */
export function prepareWardrobeGripRoll(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  desired: IAutoMovieRigidTransform,
  ratio: number,
  displayed?: IAutoMovieRigidTransform,
) => IAutoMovieRigidTransform {
  const shown: ReturnType<typeof prepareWardrobeGrip> = prepareWardrobeGrip(
    body,
    side,
  );
  const {
    share,
  }: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (
    posture: IAutoMovieMotionHumanPosture,
    desired: IAutoMovieRigidTransform,
    ratio: number,
    displayed?: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform => {
    if (ratio <= 0) return ORIGIN;
    const turn: IAutoMovieRigidTransform["rotation"] =
      AutoMovieCoreRigidTransform.prepareRelative(
        displayed ?? shown(posture),
      )(desired).rotation;
    return {
      ...ORIGIN,
      rotation: AutoMovieCoreQuaternion.prepareSlerp(
        ORIGIN.rotation,
        turn,
      )(share(ratio)),
    };
  };
}
