import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_CHEST } from "../../internal/body-kinematics/HUMAN_BONES_CHEST";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";

/*
 * Prepare a fixed chest frame for several points carried with a movement.
 * Parameter body: The unchanged body whose trunk carries the points.
 * Parameter standing: The unchanged posture where each source point was authored.
 * Returns: A current-posture reader; each call reads its chest once and
 * returns a point transform from the original world frame to the current
 * world frame.
 */
export function prepareHumanPlacedCarryFrom(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HUMAN_BONES_CHEST);
  const from: IAutoMovieResolvedBone =
    trunk(standing)[AutoMovieEngineBoneIndex.chest]!;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    from.worldRotation,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): ((point: IAutoMovieVector3) => IAutoMovieVector3) => {
    const to: IAutoMovieResolvedBone =
      trunk(posture)[AutoMovieEngineBoneIndex.chest]!;
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      to.worldRotation,
      inverse,
    );
    return (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        to.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          rotation,
          AutoMovieEngineVector3.subtract(point, from.worldPosition),
        ),
      );
  };
}
