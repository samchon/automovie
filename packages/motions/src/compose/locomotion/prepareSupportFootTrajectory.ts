import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanLeg } from "../internal/AutoMovieMotionHumanLeg";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import type { supportTrajectory } from "./supportTrajectory";
import { prepareHumanFootAt } from "../../posture/internal/prepareHumanFootAt";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";

/*
 * Prepare a writer that puts one foot, flat and facing the route's heading, on
 * the straight trajectory between two toe-joint positions. Between two fitted keys
 * the joint-space blend can sweep a free foot through an edge the keys clear,
 * and can tilt a bearing foot off a level top; the writer replaces the leg's
 * goal with the foot on its trajectory. With `bearing` the goal plants the foot,
 * and with equal ends it holds the foot in place. Given the root at both ends,
 * the trajectory is expressed in the moving root's frame, as an effector path is
 * while the root travels: the foot's offset from the root blends from its start
 * to its end offset. Both ends being reachable, every blend is, so the leg
 * never over-reaches mid-trajectory.
 * Parameter body: The canonical motion body.
 * Parameter side: The foot.
 * Parameter yaw: The route's heading, degrees.
 * Parameter from: The toe joint's first position, world metres.
 * Parameter to: The toe joint's last position, world metres.
 * Parameter bearing: Whether the foot bears on its target rather than swings; a
 * swing when absent.
 * Parameter rootFrom: The root at the trajectory's start, world metres; with ootTo the
 * trajectory is carried by the moving root.
 * Parameter rootTo: The root at the trajectory's end, world metres.
 * Parameter turns: The foot's world rotations at the trajectory's two keys: the
 * foot turns from the first to the second over the trajectory (spherical
 * interpolation), heading and pitch alike, so it meets both keys as they are
 * and a swinging foot keeps the weightless ankle's range the keys keep; flat
 * at `yaw` throughout when absent.
 * Returns: A writer of that leg and its toes at a share in [0, 1] of the
 * trajectory, leaving the other limbs alone.
 */
export function prepareSupportFootTrajectory(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  yaw: number,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  bearing: boolean = false,
  rootFrom?: IAutoMovieVector3,
  rootTo?: IAutoMovieVector3,
  turns?: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
): supportTrajectory.Write {
  const carried: boolean = rootFrom !== undefined && rootTo !== undefined;
  const fromOffset: IAutoMovieVector3 = carried
    ? AutoMovieEngineVector3.subtract(from, rootFrom!)
    : from;
  const toOffset: IAutoMovieVector3 = carried
    ? AutoMovieEngineVector3.subtract(to, rootTo!)
    : to;
  const at: ReturnType<typeof prepareHumanFootAt> = prepareHumanFootAt(
    body,
    side,
    "mtp",
    yaw,
    0,
  );
  const rotation: IAutoMovieQuaternion = HumanFootRotation(yaw, 0);
  const goal: ReturnType<typeof AutoMovieMotionHumanLeg.preparePlacement> =
    AutoMovieMotionHumanLeg.preparePlacement(body, side, rotation);
  const contact: IAutoMovieVector3 = humanFootOffset(body, side, "mtp");
  const leg: AutoMovieHumanLimb = side === "left" ? "leftLeg" : "rightLeg";
  const toes: AutoMovieHumanoidBone =
    side === "left" ? "leftToes" : "rightToes";
  // The foot's turn at a share: the keys' rotations carried between them.
  function placed(
    toe: IAutoMovieVector3,
    share: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    if (turns === undefined) return at(toe);
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
      turns[0],
      turns[1],
      share,
    );
    return {
      ankle: AutoMovieEngineVector3.subtract(
        toe,
        AutoMovieEngineQuaternion.rotateVector(turned, contact),
      ),
      rotation: turned,
    };
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    share: number,
  ): IAutoMovieMotionHumanPosture => {
    const toe: IAutoMovieVector3 = carried
      ? AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineVector3.lerp(fromOffset, toOffset, share),
        )
      : AutoMovieEngineVector3.lerp(from, to, share);
    const placement: IAutoMovieMotionHumanFoot.IPlacement = placed(toe, share);
    return {
      ...posture,
      joints: { ...posture.joints, [toes]: [0, 0, 0] },
      limbs: {
        ...posture.limbs,
        [leg]: {
          ...goal(posture, placement, bearing),
          contact,
        },
      },
    };
  };
}
