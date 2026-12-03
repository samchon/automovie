import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";
import type { IHumanArmPlannedInstant } from "./IHumanArmPlannedInstant";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import type { HumanArmTrajectoryLaid } from "../../posture/internal/HumanArmTrajectoryLaid";
import { prepareCertifyHumanArmTracks } from "../../posture/internal/certifyHumanArmTracks";
import type { IHumanArmPlannedRefusal } from "./AutoMovieMotionHumanArmPlanned";
import { prepareHumanArmPlayed } from "./prepareHumanArmPlayed";
import { motionHumanArmRetimed } from "./motionHumanArmRetimed";
import type { IHumanArmPlannedSolveScope } from "./IHumanArmPlannedSolveScope";

/*
 * The solve of an arms' plan (`humanArmPlannedPlanned`): the
 * laid trajectory kept when admitted; otherwise independent paths for a pair with
 * separate sites whose trajectory fails on collision, certified together; otherwise
 * the optimiser seeded by the trajectory and an earlier plan's solution, its own
 * solution or the path a refusal for time was reached at handed on. Each hand
 * then plays the finger state its bases carried. Read from the plan's body,
 * span, arms, handover, trajectory, readings and problem.
 * Parameter scope: What the plan solves with.
 * Returns: Each arm's trajectory.
 * When no trajectory meets the constraints
 * (`HumanArmTrajectory.solve`).
 */
export function motionHumanArmPlannedSolve(
  scope: IHumanArmPlannedSolveScope,
  tentative: boolean = false,
): readonly IAutoMovieMotionHumanArmTrajectory.Played[] {
  const {
    body,
    span,
    carries,
    plan,
    laid,
    fitted,
    aimed,
    without,
    read,
    instants,
    waypoints,
    problem,
    refusal,
    planned,
  }: IHumanArmPlannedSolveScope = scope;
  let solved: IAutoMovieMotionHumanArmTrajectory.Trajectory[];
  if (laid?.admitted === true) solved = laid.trajectories;
  else {
    // An earlier plan's solution of these arms, carried onto this span,
    // starts the solve; this plan's own is left for the next. Both are
    // keyed by the arms and the group's place among its plan's groups.
    const key: string =
      (plan?.ordinal === undefined ? "" : `${plan.ordinal}:`) +
      carries
        .map((c: IAutoMovieMotionHumanArmPlanned.IPlanned): string => c.side)
        .join("+");
    function keep(state: IAutoMovieMotionHumanArmTrajectory.IState): void {
      const last: IAutoMovieMotionHumanArmPlanned.ITogether["last"] =
        plan?.last;
      if (last === undefined) return;
      const next: IAutoMovieMotionHumanArmPlanned.IWarm = {
        group: key,
        span,
        state,
      };
      const index: number = last.findIndex(
        ({ group }: IAutoMovieMotionHumanArmPlanned.IWarm): boolean => group === key,
      );
      if (index < 0) last.push(next);
      else last[index] = next;
    }
    const earlier: IAutoMovieMotionHumanArmPlanned.IWarm | undefined =
      plan?.warm?.find(({ group }): boolean => group === key);
    const separate:
      | IAutoMovieMotionHumanArmTrajectory.Trajectory[]
      | undefined =
      earlier === undefined &&
      (laid?.refused === "probe" || laid?.refused === "swept") &&
      carries.length === 2 &&
      carries.every(
        (carry: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean =>
          carry.on === undefined &&
          carry.grasp === undefined &&
          carry.perceived === undefined,
      )
        ? independent(laid)
        : undefined;
    if (separate !== undefined) solved = separate;
    else {
      // A hold from the first instant (`ready` at `start`) has no reach:
      // the arm is already on its site as it enters, so its hold starts
      // from the rest it enters in, not from a cold fit of another branch
      // that no path of no time could join.
      const guesses: readonly IAutoMovieMotionHumanArmAngles.IAngles[] =
        carries.map(
          (
            c: IAutoMovieMotionHumanArmPlanned.IPlanned,
            a: number,
          ): IAutoMovieMotionHumanArmAngles.IAngles =>
            span.ready <= span.start ? c.rest : fitted(a)(span.ready),
        );
      const times: number[] = waypoints();
      // A refusal for time hands on the path it was reached at: the replan
      // at the slower time the refusal names starts from it (`warm`).
      const told: HumanArmTrajectory.IMirrorTold = { flip: false };
      let result: HumanArmTrajectory.ISolved;
      try {
        result = HumanArmTrajectory.solve(
          (knots: readonly number[]): HumanArmTrajectory.IProblem =>
            problem(knots, guesses),
          times,
          laid,
          earlier === undefined
            ? undefined
            : motionHumanArmRetimed(earlier, span),
          plan?.stretches === true,
          told,
        );
      } catch (error: unknown) {
        if (!tentative) {
          if (told.state !== undefined) keep(told.state);
          plan?.refuse?.(key, error);
        }
        // The plan's replan reads which group refused (`within`).
        const refused: IHumanArmPlannedRefusal | undefined = refusal();
        if (refused !== undefined) {
          refused.group = key;
          refused.error = error;
        }
        throw error;
      }
      keep(result.state);
      solved = result.trajectories;
    }
  }
  // Each hand plays the finger state its bases carried, between the
  // instants the plan read (`prepareHumanArmPlayed`).
  const played: IHumanArmPlannedInstant[] = instants
    .filter(
      ({ fingers }: IHumanArmPlannedInstant): boolean => fingers !== undefined,
    )
    .sort(
      (x: IHumanArmPlannedInstant, y: IHumanArmPlannedInstant): number =>
        x.time - y.time,
    );
  return carries.map(
    (
      _c: IAutoMovieMotionHumanArmPlanned.IPlanned,
      a: number,
    ): IAutoMovieMotionHumanArmTrajectory.Played => {
      const digits: (
        t: number,
      ) => IAutoMovieMotionHumanPosture["joints"] = prepareHumanArmPlayed(
        played.map(({ time }: IHumanArmPlannedInstant): number => time),
        played.map(
          ({
            fingers,
          }: IHumanArmPlannedInstant): IAutoMovieMotionHumanPosture["joints"] =>
            fingers![a]!,
        ),
      );
      const arm: IAutoMovieMotionHumanArmTrajectory.Trajectory = solved[a]!;
      return (t: number): IAutoMovieMotionHumanArmTrajectory.IPlayed => ({
        ...arm(t),
        digits: digits(t),
      });
    },
  );

  /*
   * Try separate paths while keeping the coupled clock and borrowing
   * completed inputs only.
   */
  function independent(
    trajectory: HumanArmTrajectoryLaid.IAdmitted,
  ): IAutoMovieMotionHumanArmTrajectory.Trajectory[] | undefined {
    const outside: symbol = Symbol();
    const completed = new Set(
      instants.filter(({ base }) => base !== undefined).map(({ time }) => time),
    );
    const source = new Map(read.map((entry: IHumanArmPlannedReadEntry) => [entry.time, entry] as const));
    function prior(t: number): IAutoMovieMotionHumanPosture {
      // A completed base at this time proves both original goals were read.
      if (!completed.has(t)) throw outside;
      return without(source.get(t)!.posture);
    }
    try {
      const tracks: IAutoMovieMotionHumanArmTrajectory.Trajectory[] =
        carries.map(
          (
            carry: IAutoMovieMotionHumanArmPlanned.IPlanned,
            arm: number,
          ): IAutoMovieMotionHumanArmTrajectory.Trajectory => {
            const own: (t: number) => IAutoMovieHumanLimbGoal = aimed(arm);
            return planned(
              body,
              span,
              [
                {
                  ...carry,
                  goal: (
                    _: IAutoMovieMotionHumanPosture,
                    t: number,
                  ): IAutoMovieHumanLimbGoal => {
                    if (!completed.has(t)) throw outside;
                    return own(t);
                  },
                },
              ],
              prior,
              { tempo: plan?.tempo },
              trajectory.read.context.speed,
            )[0]!;
          },
        );
      return prepareCertifyHumanArmTracks(trajectory.read.context)(tracks);
    } catch (error: unknown) {
      if (error === outside || error instanceof AutoMovieMotionHumanRefusal)
        return undefined;
      throw error;
    }
  }
}

/*
 * What the solve of an arms' plan reads.
 */
