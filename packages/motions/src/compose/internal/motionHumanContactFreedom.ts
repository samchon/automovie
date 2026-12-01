import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanContactFreedomResolved } from "../../posture/internal/humanContactFreedomResolved";

/*
 * A held contact's freedom as the planners read it at one second: a path
 * (`IAutoMovieMotionContactFreedomPath`) resolved into the cylinder it is
 * then, its run's frame read live in the context (a rein on a horse's moving
 * head, a swaying rope); a slab whose normal another frame names
 * (`IAutoMovieMotionContactFreedomSlab.of`) resolved into the goal's hand, as
 * Drake states an angle between two vectors by the frame each is in (a09e193,
 * `multibody/inverse_kinematics/angle_between_vectors_constraint.h`); any other
 * freedom, or none, as it is.
 *
 * Every command that writes a limb goal from an authored freedom calls this
 * at each second it writes the goal, so no planner meets a path or a frame.
 * Parameter context: The occurrence's context, which reads the run's frame.
 * Parameter freedom: The authored freedom; none when absent.
 * Parameter seconds: Seconds since the action's start.
 * Parameter contact: The contact's world point at the second.
 * Parameter hand: The hand's world rotation at the second.
 * Returns: The freedom with any path or frame resolved.
 */
export function motionHumanContactFreedom(
  context: IAutoMovieMotionHumanActionContext,
  freedom: IAutoMovieMotionContactFreedom | undefined,
  seconds: number,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
): IAutoMovieMotionContactFreedom | undefined {
  if (freedom?.type === "slab" && freedom.of !== undefined)
    return {
      type: "slab",
      normal: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(hand),
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieMotionHumanFrame.at(context, {
            target: freedom.of,
            seconds,
          }).rotation,
          freedom.normal,
        ),
      ),
      ...(freedom.turn === undefined ? {} : { turn: freedom.turn }),
      ...(freedom.bias === undefined ? {} : { bias: freedom.bias }),
    };
  if (freedom?.type !== "path") return freedom;
  return humanContactFreedomResolved(
    freedom,
    AutoMovieMotionHumanFrame.at(context, { target: freedom.along, seconds }),
    contact,
    hand,
  );
}
