import { AutoMovieEngineMotionSampling, AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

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
  const shown: ReturnType<typeof prepareWardrobeGrip> = prepareWardrobeGrip(body, side);
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (
    posture: IAutoMovieMotionHumanPosture,
    desired: IAutoMovieRigidTransform,
    ratio: number,
    displayed?: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform => {
    if (ratio <= 0) return STILL;
    const turn: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEngineRigidTransform.prepareRelative(
        displayed ?? shown(posture),
      )(desired).rotation;
    return {
      ...STILL,
      rotation: AutoMovieEngineQuaternion.prepareSlerp(
        STILL.rotation,
        turn,
      )(share(ratio)),
    };
  };
}

/**
 * Zero displacement before a rounded grip starts to roll.
 */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
