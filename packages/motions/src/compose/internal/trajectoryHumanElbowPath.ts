import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { humanArmPlannedPlanned } from "./AutoMovieMotionHumanArmPlanned";
import type { ITrajectoryHumanElbowPathProps } from "./ITrajectoryHumanElbowPathProps";
import { trajectoryHumanElbowPathSide } from "./trajectoryHumanElbowPathSide";

/*
 * An arm's change of elbow path over a stretch of a continued trajectory, planned
 * by the trajectory planner (`humanArmPlannedPlanned`).
 *
 * A trajectory that continues an arm's swivel from one instant to the next keeps it
 * on one elbow path: where the arc of swivels that takes the hand's asked turn
 * vanishes while another path takes it (`HumanLimbVanishedRefusal`), no
 * continuation reaches the other path, and a jump between two frames would
 * swing the elbow across in no time. The hand's change is planned instead as
 * one hold over the stretch, from the arm the trajectory had at the stretch's start
 * and on the goal's site at every waypoint, the planner free to move the elbow
 * between them and its own constraints (clearance, speed) admitting the path or
 * refusing it. The rest of the plan is the plan's own.
 * Parameter props: The body, the arm, the stretch's seconds and instants, the
 * plan's posture and the arm the stretch starts with.
 * Returns: The arm planned over the stretch.
 * When no trajectory meets the planner's constraints
 * (`HumanArmTrajectory.solve`).
 */
export function trajectoryHumanElbowPath(
  props: ITrajectoryHumanElbowPathProps,
): IAutoMovieMotionHumanArmTrajectory.Played {
  const { body, limb, times, instants, posture, rest, hold } = props;
  const side: AutoMovieHumanSide = trajectoryHumanElbowPathSide(limb);
  const from: number = times[0]!;
  const to: number = times.at(-1)!;
  // The posture so far the arm is planned against: the plan's own, the
  // planned arm's goal left out.
  function without(seconds: number): IAutoMovieMotionHumanPosture {
    const at: IAutoMovieMotionHumanPosture = posture(seconds);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...at.limbs };
    delete limbs[limb];
    return { ...at, limbs };
  }
  return humanArmPlannedPlanned(
    body,
    {
      start: from,
      ready: from,
      relax: to,
      end: to,
      knots: times.filter(
        (t: number): boolean => t > from && t < to && instants.includes(t),
      ),
    },
    [
      {
        side,
        rest,
        ...(hold === undefined ? {} : { hold }),
        goal: (
          _: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieHumanLimbGoal => posture(seconds).limbs[limb]!,
        weight: (): number => 1,
      },
    ],
    without,
  ).get(side)!;
}
