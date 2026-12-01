import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCarriedWristCircle } from "./HumanCarriedWristCircle";
import { prepareHumanHandMovingTarget } from "../../posture/internal/HumanHandTarget";

/*
 * The changing palm normal places its wrist while the fixed hand geometry is
 * shared.
 */
export function humanCarriedGripGapsPrepareGap(
  bearer: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shape?: IAutoMovieMotionHumanCarried.IHold["shape"],
): (
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
) => number {
  const palm: ReturnType<typeof prepareHumanHandMovingTarget>["wrist"] =
    prepareHumanHandMovingTarget(
      bearer,
      side,
      shape === undefined ? undefined : { shape },
    ).wrist;
  const arm: number = bearer.measure.upperArm + bearer.measure.forearm;
  return (
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
    place: IAutoMovieMotionHumanCarriedCouplingPose.IHold,
  ): number => {
    const wrist: IAutoMovieVector3 = palm(
      { root: { x: 0, y: 0, z: 0 }, yaw: 0 },
      place,
      place.forward,
    ).point;
    const shoulder: IAutoMovieVector3 = bones.get(
      `${side}UpperArm`,
    )!.worldPosition;
    if (place.forward !== undefined)
      return AutoMovieEngineVector3.distance(wrist, shoulder) - arm;
    return (
      humanCarriedWristCircle(place.point, place.normal, wrist, shoulder)
        .distance - arm
    );
  };
}
