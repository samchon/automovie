import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { ISupportTrajectoryLeg } from "./ISupportTrajectoryLeg";
import type { SupportTrajectoryWrite } from "./SupportTrajectoryWrite";
import { prepareSupportFootTrajectory } from "./prepareSupportFootTrajectory";
import { supportContactOnFloor } from "../../internal/support-contacts/supportContactOnFloor";

/*
 * The free-foot writer of one stretch, carried by the root between the
 * interval's two keys.
 * Parameter body: The canonical motion body.
 * Parameter leg: The stretch.
 * Parameter rootFrom: The root at the interval's first key, world metres.
 * Parameter rootTo: The root at its second key, world metres.
 * Parameter turns: The foot's world rotations at the interval's two keys; it
 * turns from the first to the second over the stretch, flat at `leg.yaw`
 * when absent.
 * Returns: The writer.
 */
export function supportTrajectoryCarried(
  body: IAutoMovieMotionHumanBody,
  leg: ISupportTrajectoryLeg,
  rootFrom: IAutoMovieVector3,
  rootTo: IAutoMovieVector3,
  turns?: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
): SupportTrajectoryWrite {
  // A place on the floor plane is the sole's, the foot bearing flat on it;
  // the trajectory is the toes' joint's, which then stands its flat height
  // above the floor.
  const joint: number = prepareHumanFootPoint(
    body,
    leg.side,
    "mtp",
  )()({
    ankle: { x: 0, y: body.measure.ankleHeight, z: 0 },
    rotation: HumanFootRotation(0, 0),
  }).y;
  function toes(point: IAutoMovieVector3): IAutoMovieVector3 {
    return supportContactOnFloor(point)
      ? { ...point, y: point.y + joint }
      : point;
  }
  return prepareSupportFootTrajectory(
    body,
    leg.side,
    leg.yaw,
    toes(leg.from),
    toes(leg.to),
    false,
    rootFrom,
    rootTo,
    turns,
  );
}
