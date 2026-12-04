import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanContactWindow,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import type { IDanceFootworkFoot } from "./IDanceFootworkFoot";
import { prepareDanceFootworkFeet } from "./prepareDanceFootworkFeet";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { motionClock } from "../phase-clock/motionClock";
import { danceFootworkCarry } from "./danceFootworkCarry";

/**
 * Compose a keyed dance's trajectory into its plan: both feet's rows and
 * contacts, the carriage row, and the clock of its instants.
 * Parameter body: The dancer's body.
 * Parameter entry: The entry posture, the plan's base.
 * Parameter trajectory: The trajectory.
 * Parameter support: What a bearing foot stands on.
 * Parameter feet: The feet the caller already built from the trajectory's keys
 * and its end under the same support (`foot`); built here when absent.
 * Returns: The plan.
 */
export function danceFootworkCompose(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  trajectory: IAutoMovieMotionHumanDanceTrajectory,
  support: IAutoMovieMotionHumanContactWindow["support"],
  feet?: Readonly<Record<AutoMovieHumanSide, IDanceFootworkFoot>>,
): IAutoMovieMotionHumanActionPlan {
  const { left, right } = feet ?? prepareDanceFootworkFeet(body, trajectory, support);
  return composeMotionHumanAction({
    base: humanBaseStill(trajectory.end, entry, [
      ...left.contacts,
      ...right.contacts,
      ...(trajectory.holds ?? []).map(
        (
          hold: IAutoMovieMotionHumanDanceTrajectory.IHold,
        ): IAutoMovieMotionHumanContactWindow => ({
          part: `${hold.side}Hand`,
          kind: "grip",
          start: hold.start,
          end: hold.end,
          support: { kind: "person", subject: hold.subject, bone: hold.bone },
        }),
      ),
    ]),
    clock: motionClock(trajectory.end, trajectory.instants),
    primitives: [
      danceFootworkCarry(
        body,
        trajectory.end,
        trajectory.hips,
        trajectory.yaw,
        trajectory.joints,
        trajectory.hands,
      ),
      left.primitive,
      right.primitive,
    ],
  });
}
