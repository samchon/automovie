import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { HumanContactFreedom } from "../../posture/internal/HumanContactFreedom";

/*
 * A held contact's freedom as the planners read it at one second: a path
 * (`IAutoMovieMotionContactFreedom.IPath`) resolved into the cylinder it is
 * then, its run's frame read live in the context (a rein on a horse's moving
 * head, a swaying rope); any other freedom, or none, as it is.
 *
 * Every command that writes a limb goal from an authored freedom calls this
 * at each second it writes the goal, so no planner meets a path.
 * Parameter context: The occurrence's context, which reads the run's frame.
 * Parameter freedom: The authored freedom; none when absent.
 * Parameter seconds: Seconds since the action's start.
 * Parameter contact: The contact's world point at the second.
 * Parameter hand: The hand's world rotation at the second.
 * Returns: The freedom with any path resolved.
 */
export function motionHumanContactFreedom(
  context: IAutoMovieMotionHumanActionContext,
  freedom: IAutoMovieMotionContactFreedom | undefined,
  seconds: number,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
): IAutoMovieMotionContactFreedom | undefined {
  if (freedom?.type !== "path") return freedom;
  return HumanContactFreedom.resolved(
    freedom,
    AutoMovieMotionHumanFrame.at(context, { target: freedom.along, seconds }),
    contact,
    hand,
  );
}
