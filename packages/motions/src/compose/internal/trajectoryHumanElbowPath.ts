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
import { HumanLimbVanishedRefusal } from "../../posture/internal/HumanLimbVanishedRefusal";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanArmPlanned } from "./AutoMovieMotionHumanArmPlanned";
import { AutoMovieMotionHumanArmPlayed } from "./AutoMovieMotionHumanArmPlayed";

/*
 * An arm's change of elbow path over a stretch of a continued trajectory, planned
 * by the trajectory planner (`AutoMovieMotionHumanArmPlanned.planned`).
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
  props: trajectoryHumanElbowPath.IProps,
): IAutoMovieMotionHumanArmTrajectory.Played {
  const { body, limb, times, instants, posture, rest, hold } = props;
  const side: AutoMovieHumanSide = trajectoryHumanElbowPath.side(limb);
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
 * The stretch, the arm's side and its seed of `trajectoryHumanElbowPath`.
 */
export namespace trajectoryHumanElbowPath {
  /*
   * What a continued trajectory lays with `laid`: its instants, how it fits each
   * knot from the one before, and how a knot is read and laid on a planned
   * arm.
   */
  export interface ITrajectory<Knot> {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The trajectory's knots, seconds, ascending.
     */
    times: readonly number[];

    /*
     * The plan's instants, seconds.
     */
    instants: ReadonlySet<number>;

    /*
     * The plan's posture, with the arms' goals, at a second.
     */
    posture(seconds: number): IAutoMovieMotionHumanPosture;

    /*
     * The first knot.
     */
    first(): Knot;

    /*
     * A knot fitted continuing the one before it; it throws
     * `HumanLimbVanishedRefusal` where an arm's admitted arc vanishes.
     */
    next(index: number, before: Knot): Knot;

    /*
     * The arm a knot shows.
     */
    arm(knot: Knot, index: number, limb: Limb): IAutoMovieMotionHumanArmAngles.IAngles;

    /*
     * The arm's seed a knot carries, which a planned stretch continues; none
     * when absent.
     */
    seed(knot: Knot, limb: Limb): IAutoMovieSwivelSeed | undefined;

    /*
     * A knot of a planned stretch: the arm placed as the plan plays it, the
     * other limbs continued from the knot before.
     */
    planned(
      index: number,
      before: Knot,
      limb: Limb,
      arm: IAutoMovieMotionHumanArmTrajectory.IPlayed,
    ): Knot;
  }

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
  export function laid<Knot>(trajectory: ITrajectory<Knot>): Knot[] {
    const { body, times, instants } = trajectory;
    const out: Knot[] = [];
    for (let i: number = 0; i < times.length; ++i) {
      try {
        out.push(i === 0 ? trajectory.first() : trajectory.next(i, out[i - 1]!));
      } catch (error: unknown) {
        if (i === 0 || !(error instanceof HumanLimbVanishedRefusal))
          throw error;
        const limb: Limb = error.value as Limb;
        const { from, to }: IStretch = stretch(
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
     * trajectory's knots from the stretch's start to its end.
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
     * The arm at the stretch's start, as the trajectory placed it.
     */
    rest: IAutoMovieMotionHumanArmAngles.IAngles;

    /*
     * The trajectory's seed of the arm at the stretch's start, which the planned
     * hold continues; the hold's own fit when absent.
     */
    hold?: IAutoMovieSwivelSeed;
  }

  /*
   * A stretch of a trajectory's knots, by index.
   */
  export interface IStretch {
    /*
     * The first knot, the one the trajectory reached before the vanishing knot.
     */
    from: number;

    /*
     * The last knot, at or after the vanishing knot.
     */
    to: number;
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
