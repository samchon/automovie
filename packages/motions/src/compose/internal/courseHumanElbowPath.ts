import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { HumanLimbFit } from "../../posture/internal/HumanLimbFit";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanArmPlanned } from "./AutoMovieMotionHumanArmPlanned";
import { AutoMovieMotionHumanArmPlayed } from "./AutoMovieMotionHumanArmPlayed";

/*
 * An arm's change of elbow path over a stretch of a continued course, planned
 * by the trajectory planner (`AutoMovieMotionHumanArmPlanned.planned`).
 *
 * A course that continues an arm's swivel from one instant to the next keeps it
 * on one elbow path: where the arc of swivels that takes the hand's asked turn
 * vanishes while another path takes it (`HumanLimbVanishedRefusal`), no
 * continuation reaches the other path, and a jump between two frames would
 * swing the elbow across in no time. The hand's change is planned instead as
 * one hold over the stretch, from the arm the course had at the stretch's start
 * and on the goal's site at every waypoint, the planner free to move the elbow
 * between them and its own constraints (clearance, speed) admitting the path or
 * refusing it. The rest of the plan is the plan's own.
 * Parameter props: The body, the arm, the stretch's seconds and instants, the
 * plan's posture and the arm the stretch starts with.
 * Returns: The arm planned over the stretch.
 * When no trajectory meets the planner's constraints
 * (`HumanArmTrajectory.solve`).
 */
export function courseHumanElbowPath(
  props: courseHumanElbowPath.IProps,
): IAutoMovieMotionHumanArmTrajectory.Played {
  const { body, limb, times, instants, posture, rest, hold } = props;
  const side: AutoMovieHumanSide = courseHumanElbowPath.side(limb);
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
  return AutoMovieMotionHumanArmPlanned.planned(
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
 * The stretch, the arm's side and its seed of `courseHumanElbowPath`.
 */
export namespace courseHumanElbowPath {
  /*
   * An arm whose elbow path can vanish.
   */
  export type Limb = "leftArm" | "rightArm";

  /*
   * What the change of elbow path is planned from.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The arm.
     */
    limb: Limb;

    /*
     * The stretch's waypoints, seconds since the plan's start, ascending: the
     * course's knots from the stretch's start to its end.
     */
    times: readonly number[];

    /*
     * The plan's instants, seconds; a waypoint among them is a knot the hand
     * meets its goal at exactly.
     */
    instants: ReadonlySet<number>;

    /*
     * The plan's posture, with the arm's goal, at a second since its start.
     */
    posture(seconds: number): IAutoMovieMotionHumanPosture;

    /*
     * The arm at the stretch's start, as the course placed it.
     */
    rest: IAutoMovieMotionHumanArmAngles.IAngles;

    /*
     * The course's seed of the arm at the stretch's start, which the planned
     * hold continues; the hold's own fit when absent.
     */
    hold?: IAutoMovieSwivelSeed;
  }

  /*
   * A stretch of a course's knots, by index.
   */
  export interface IStretch {
    /*
     * The first knot, the one the course reached before the vanishing knot.
     */
    from: number;

    /*
     * The last knot, at or after the vanishing knot.
     */
    to: number;
  }

  /*
   * The stretch about a vanishing knot: from the plan's instant (or the
   * course's first knot) at or before the knot before it, to the plan's
   * instant (or the course's last knot) at or after it, within the knots that
   * hold the arm's goal.
   * Parameter times: The course's knots, seconds.
   * Parameter at: The vanishing knot's index, at least 1.
   * Parameter instants: The plan's instants, seconds.
   * Parameter held: Whether the plan writes the arm's goal at a knot.
   * Returns: The stretch.
   */
  export function stretch(
    times: readonly number[],
    at: number,
    instants: ReadonlySet<number>,
    held: (index: number) => boolean,
  ): IStretch {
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
  export function side(limb: Limb): AutoMovieHumanSide {
    return limb === "leftArm" ? "left" : "right";
  }

  /*
   * The swivel and branch of the planned arm at a second, read in closed form
   * from the plan's posture with the arm written as the plan plays it
   * (`HumanLimbFit.seed`).
   * Parameter body: The body.
   * Parameter posture: The plan's posture at the second.
   * Parameter limb: The arm.
   * Parameter arm: The planned arm at the second.
   * Returns: Its seed; none where the arm shows none.
   */
  export function seed(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    limb: Limb,
    arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
  ): IAutoMovieSwivelSeed | null {
    return HumanLimbFit.seed(
      body,
      resolveHumanPosture(
        body,
        AutoMovieMotionHumanArmPlayed.written(
          posture,
          side(limb),
          arm,
          arm.digits,
        ),
      ),
      limb,
    );
  }
}
