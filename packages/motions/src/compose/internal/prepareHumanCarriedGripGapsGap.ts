import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanHandMovingTarget,
} from "../../posture/internal/prepareHumanHandMovingTarget";
import { humanCarriedWristCircle } from "./humanCarriedWristCircle";

/*
 * Distance in metres beyond the bearing arm's real wrist reach, or at most
 * zero within reach. The changing palm normal places its wrist while the fixed
 * hand geometry is shared.
 */
export function prepareHumanCarriedGripGapsGap(
  bearer: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shape?: IAutoMovieMotionHumanCarried.IHold["shape"],
): (
  bones: IAutoMovieResolvedBones,
  place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
) => number {
  const palm: ReturnType<typeof prepareHumanHandMovingTarget>["wrist"] =
    prepareHumanHandMovingTarget(
      bearer,
      side,
      shape === undefined ? undefined : { shape },
    ).wrist;
  const arm: number = bearer.measure.upperArm + bearer.measure.forearm;
  const upper: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftUpperArm
      : AutoMovieEngineBoneIndex.rightUpperArm;
  return (
    bones: IAutoMovieResolvedBones,
    place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
  ): number => {
    const wrist: IAutoMovieVector3 = palm(
      { root: { x: 0, y: 0, z: 0 }, yaw: 0 },
      place,
      place.forward,
    ).point;
    const shoulder: IAutoMovieVector3 = bones[upper]!.worldPosition;
    if (place.forward !== undefined)
      return AutoMovieEngineVector3.distance(wrist, shoulder) - arm;
    return (
      humanCarriedWristCircle(place.point, place.normal, wrist, shoulder)
        .distance - arm
    );
  };
}
