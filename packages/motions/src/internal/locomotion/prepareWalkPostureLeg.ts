import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import type { IWalkReachGround } from "../walking-terrain/IWalkReachGround";
import type { IWalkPostureReached } from "./IWalkPostureReached";
import type { PrepareWalkPostureLegGoal as ILeg } from "./PrepareWalkPostureLegGoal";

/**
 * A leg's goals, its knee's rest given in the body's frame.
 */
export function prepareWalkPostureLeg(rest: IAutoMovieVector3): ILeg {
  return (
    { root, yaw }: Pick<IWalkReachGround, "root" | "yaw">,
    foot: IWalkPostureReached,
    outward: number = 0,
  ): IAutoMovieHumanLimbGoal => ({
    point: foot.ankle,
    // The foot has no axial joint: its own heading carries the knee's
    // bend hint even when a folded shank pitches it past vertical.
    bend: prepareHumanFramePoint({
      origin: prepareHumanFramePoint({ origin: root, yaw })(rest),
      yaw: humanFootHeading(foot.rotation) + outward,
    })({ x: 0, y: 0, z: 1 }),
    rotation: foot.rotation,
    ...(foot.contact === undefined
      ? {}
      : { planted: true, contact: { ...foot.contact } }),
  });
}
