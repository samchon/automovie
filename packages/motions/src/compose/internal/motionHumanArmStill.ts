import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanArmGeometry as G } from "../../posture/internal/HumanArmGeometry";
import { HumanArmTrajectoryContext } from "../../posture/internal/HumanArmTrajectoryContext";
import { HumanArmTrajectoryEvaluate } from "../../posture/internal/HumanArmTrajectoryEvaluate";
import type { HumanArmTrajectoryModel as M } from "../../posture/internal/HumanArmTrajectoryModel";
import { AutoMovieMotionHumanArmAngles } from "./AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmObservation } from "./AutoMovieMotionHumanArmObservation";

/*
 * The arm planner's own judgement of a still arm: one arm held on its goal in
 * a pose, read as the planner reads a still waypoint of its course, so a law
 * that places an arm outside a course (a seated rest) judges it by the very
 * measure that admits or refuses the motion through it. The arm is read
 * against what the planner reads it against at that instant
 * (`AutoMovieMotionHumanArmObservation.based`, the hand on its hold), on its
 * goal's site (`AutoMovieMotionHumanArmObservation.site`), in a still context
 * (`HumanArmTrajectoryContext`, `still`), by the trajectory's evaluator
 * (`HumanArmTrajectoryEvaluate`). The probes' allowances are those of the
 * reference arm, as a course reads them from the arm it leaves from: pass the
 * arm the course that will hold this arm starts at.
 * Parameter body: The body.
 * Parameter pose: The resolved pose, the arm in it at its angles.
 * Parameter side: The arm.
 * Parameter goal: The arm's goal in the pose.
 * Parameter reference: The arm the allowances are read from.
 * Returns: The worst reading past its slack: its depth, millimetres, and what it
 * is; zero depth when the arm is clear and on its site.
 */
export function motionHumanArmStill(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
  goal: IAutoMovieHumanLimbGoal,
  reference: IAutoMovieMotionHumanArmClearance.IArm,
): motionHumanArmStill.IReading {
  const arm: IAutoMovieMotionHumanArmClearance.IArm =
    AutoMovieMotionHumanArmAngles.angles(pose, side);
  const site: M.ISite = AutoMovieMotionHumanArmObservation.site(
    body,
    pose,
    { side },
    goal,
  );
  const base: ReturnType<typeof AutoMovieMotionHumanArmObservation.based> =
    AutoMovieMotionHumanArmObservation.based(pose, [goal], [true]);
  // The still waypoint between two of its own, as the planner reads a hold
  // instant between its neighbours; the last reads the arm itself.
  const times: readonly number[] = [-STEP, 0, STEP];
  const context: M.IContext = HumanArmTrajectoryContext({
    body,
    times,
    bases: times.map(
      (): ReturnType<typeof AutoMovieMotionHumanArmObservation.based> => base,
    ),
    arms: [
      {
        side,
        rest: reference,
        back: arm,
        sites: times.map((): M.ISite => site),
      },
    ],
    still: true,
  });
  const coordinates: number[] = G.encode(context.setups[0]!, arm);
  const worst: M.IWorst = HumanArmTrajectoryEvaluate(context, [
    times.map((): number[] => coordinates),
  ]).worst;
  return { depth: Math.max(0, worst.value), what: worst.what };
}

/*
 * What `motionHumanArmStill` reads.
 */
export namespace motionHumanArmStill {
  /*
   * A still arm's worst reading.
   */
  export interface IReading {
    /*
     * How far past its slack the worst term lies, millimetres; zero when
     * none does.
     */
    depth: number;

    /*
     * What the worst term is, as the planner names it.
     */
    what: string;
  }
}

/*
 * The seconds between the still waypoint and each of its neighbours: one frame
 * at 60 frames a second.
 */
const STEP: number = 1 / 60;
