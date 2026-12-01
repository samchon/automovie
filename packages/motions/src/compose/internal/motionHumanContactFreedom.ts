import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanContactFreedomResolved } from "../../posture/internal/humanContactFreedomResolved";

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
 * Returns: The freedom with any path or frame resolved, at seconds since the
 * action's start, the contact's world point and the hand's world rotation then.
 */
export function prepareHumanContactFreedom(
  context: IAutoMovieMotionHumanActionContext,
  freedom: IAutoMovieMotionContactFreedom | undefined,
): (
  t: number,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
) => IAutoMovieMotionContactFreedom | undefined {
  if (freedom?.type === "slab" && freedom.of !== undefined) {
    const frame: (t: number) => IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, { target: freedom.of });
    return (
      t: number,
      _contact: IAutoMovieVector3,
      hand: IAutoMovieQuaternion,
    ): IAutoMovieMotionContactFreedom => ({
      type: "slab",
      normal: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(hand),
        AutoMovieEngineQuaternion.rotateVector(
          frame(t).rotation,
          freedom.normal,
        ),
      ),
      ...(freedom.turn === undefined ? {} : { turn: freedom.turn }),
      ...(freedom.bias === undefined ? {} : { bias: freedom.bias }),
    });
  }
  if (freedom?.type !== "path")
    return (): IAutoMovieMotionContactFreedom | undefined => freedom;
  const frame: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: freedom.along });
  const resolved: ReturnType<typeof prepareHumanContactFreedomResolved> =
    prepareHumanContactFreedomResolved(freedom);
  return (
    t: number,
    contact: IAutoMovieVector3,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieMotionContactFreedom => resolved(frame(t), contact, hand);
}
