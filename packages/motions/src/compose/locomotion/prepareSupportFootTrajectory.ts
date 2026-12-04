import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootAt } from "../../posture/internal/prepareHumanFootAt";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../internal/prepareLiveHumanLegGoal";
import type { SupportTrajectoryWrite } from "./SupportTrajectoryWrite";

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
 * Returns: A writer of that leg and its toes at a ratio in [0, 1] of the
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
): SupportTrajectoryWrite {
  const carried: boolean = rootFrom !== undefined && rootTo !== undefined;
  const offset: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      carried ? AutoMovieEngineVector3.subtract(from, rootFrom!) : from,
      carried ? AutoMovieEngineVector3.subtract(to, rootTo!) : to,
    );
  const toeAt: (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ) => IAutoMovieVector3 = carried
    ? (posture, ratio) =>
        AutoMovieEngineVector3.add(posture.root, offset(ratio))
    : (_posture, ratio) => offset(ratio);
  const at: (at: IAutoMovieVector3) => IAutoMovieMotionHumanFoot.IPlacement =
    prepareHumanFootAt(body, side, "mtp")(yaw, 0);
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "mtp",
  )();
  // The foot's turn at a ratio: the keys' rotations carried between them.
  const turnAt: ((u: number) => IAutoMovieQuaternion) | undefined =
    turns === undefined
      ? undefined
      : AutoMovieEngineQuaternion.prepareSlerp(turns[0], turns[1]);
  const placed: (
    toe: IAutoMovieVector3,
    ratio: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement =
    turnAt === undefined
      ? at
      : (toe, ratio) => {
          const turned: IAutoMovieQuaternion = turnAt(ratio);
          return {
            ankle: AutoMovieEngineVector3.subtract(
              toe,
              AutoMovieEngineQuaternion.rotateVector(turned, contact),
            ),
            rotation: turned,
          };
        };
  const goalOf: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    body,
    side,
  );
  const written: (
    posture: IAutoMovieMotionHumanPosture,
    leg: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture =
    side === "left"
      ? (posture, leg) => ({
          ...posture,
          joints: { ...posture.joints, leftToes: [0, 0, 0] },
          limbs: { ...posture.limbs, leftLeg: leg },
        })
      : (posture, leg) => ({
          ...posture,
          joints: { ...posture.joints, rightToes: [0, 0, 0] },
          limbs: { ...posture.limbs, rightLeg: leg },
        });
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture =>
    written(posture, {
      ...goalOf(posture, placed(toeAt(posture, ratio), ratio), bearing),
      contact,
    });
}
