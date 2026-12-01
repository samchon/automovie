import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HumanLimbVanishedRefusal } from "../../posture/internal/HumanLimbVanishedRefusal";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmPlannedPlanned } from "./AutoMovieMotionHumanArmPlanned";
import { humanArmPlayedWritten } from "./AutoMovieMotionHumanArmPlayed";
import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";
import type { TrajectoryHumanElbowPathLimb } from "./TrajectoryHumanElbowPathLimb";
import type { ITrajectoryHumanElbowPathTrajectory } from "./ITrajectoryHumanElbowPathTrajectory";
import type { ITrajectoryHumanElbowPathProps } from "./ITrajectoryHumanElbowPathProps";
import type { ITrajectoryHumanElbowPathStretch } from "./ITrajectoryHumanElbowPathStretch";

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
        (t: number): boolean => t > from && t < to && instants.has(t),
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

/*
 * The stretch, the arm's side and its seed of `trajectoryHumanElbowPath`.
 */

/*
 * A continued trajectory's knots, each fitted continuing the one before; where
 * an arm's admitted arc vanishes while another elbow path takes the hand's
 * turn (`HumanLimbVanishedRefusal`), the arm's change of path over the
 * stretch about the knot (`stretch`) is planned by the trajectory planner
 * (`trajectoryHumanElbowPath`) from the arm and seed the stretch starts with, and
 * the stretch's knots are laid on the planned arm. The one handling every
 * continued trajectory of an arm shares (`trajectoryLimbSwivels`,
 * `AutoMovieMotionHumanArmChain`, the performance's anchor trajectory).
 * Parameter trajectory: The trajectory's instants, fits and readings.
 * Returns: The knots, one per instant.
 * When no trajectory meets the planner's constraints,
 * or a fit refuses for another cause.
 */
export function trajectoryHumanElbowPathLaid<Knot>(trajectory: ITrajectoryHumanElbowPathTrajectory<Knot>): Knot[] {
  const { body, times, instants } = trajectory;
  const out: Knot[] = [];
  for (let i: number = 0; i < times.length; ++i) {
    try {
      out.push(i === 0 ? trajectory.first() : trajectory.next(i, out[i - 1]!));
    } catch (error: unknown) {
      if (i === 0 || !(error instanceof HumanLimbVanishedRefusal))
        throw error;
      const limb: TrajectoryHumanElbowPathLimb = error.value as TrajectoryHumanElbowPathLimb;
      const { from, to }: ITrajectoryHumanElbowPathStretch = trajectoryHumanElbowPathStretch(
        times,
        i,
        instants,
        (k: number): boolean =>
          trajectory.posture(times[k]!).limbs[limb] !== undefined,
      );
      const hold: IAutoMovieSwivelSeed | undefined = trajectory.seed(
        out[from]!,
        limb,
      );
      const played: IAutoMovieMotionHumanArmTrajectory.Played =
        trajectoryHumanElbowPath({
          body,
          limb,
          times: times.slice(from, to + 1),
          instants,
          posture: (seconds: number): IAutoMovieMotionHumanPosture =>
            trajectory.posture(seconds),
          rest: trajectory.arm(out[from]!, from, limb),
          ...(hold === undefined ? {} : { hold }),
        });
      out.length = from + 1;
      for (let k: number = from + 1; k <= to; ++k)
        out.push(trajectory.planned(k, out[k - 1]!, limb, played(times[k]!)));
      i = to;
    }
  }
  return out;
}

/*
 * The stretch about a vanishing knot: from the plan's instant (or the
 * trajectory's first knot) at or before the knot before it, to the plan's
 * instant (or the trajectory's last knot) at or after it, within the knots that
 * hold the arm's goal.
 * Parameter times: The trajectory's knots, seconds.
 * Parameter at: The vanishing knot's index, at least 1.
 * Parameter instants: The plan's instants, seconds.
 * Parameter held: Whether the plan writes the arm's goal at a knot.
 * Returns: The stretch.
 */
export function trajectoryHumanElbowPathStretch(
  times: readonly number[],
  at: number,
  instants: ReadonlySet<number>,
  held: (index: number) => boolean,
): ITrajectoryHumanElbowPathStretch {
  let from: number = at - 1;
  while (from > 0 && !instants.has(times[from]!) && held(from - 1)) --from;
  let to: number = at;
  while (to < times.length - 1 && !instants.has(times[to]!) && held(to + 1))
    ++to;
  return { from, to };
}

/*
 * The arm's side.
 * Parameter limb: The arm.
 * Returns: Its side.
 */
export function trajectoryHumanElbowPathSide(limb: TrajectoryHumanElbowPathLimb): AutoMovieHumanSide {
  return limb === "leftArm" ? "left" : "right";
}

/*
 * The swivel and branch of the planned arm at a second, read in closed form
 * from the plan's posture with the arm written as the plan plays it
 * (`readHumanLimbSeed`).
 * Parameter body: The body.
 * Parameter posture: The plan's posture at the second.
 * Parameter limb: The arm.
 * Parameter arm: The planned arm at the second.
 * Returns: Its seed; none where the arm shows none.
 */
export function trajectoryHumanElbowPathSeed(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  limb: TrajectoryHumanElbowPathLimb,
  arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
): IAutoMovieSwivelSeed | null {
  return readHumanLimbSeed(
    body,
    resolveHumanPosture(
      body,
      humanArmPlayedWritten(
        posture,
        trajectoryHumanElbowPathSide(limb),
        arm,
        arm.digits,
      ),
    ).pose,
    limb,
  );
}
