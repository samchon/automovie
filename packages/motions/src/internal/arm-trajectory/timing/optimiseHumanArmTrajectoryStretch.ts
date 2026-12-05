import {
  HUMAN_ARM_TRAJECTORY_TOLERANCE,
} from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareBoundedHumanArmKnotRates } from "./prepareBoundedHumanArmKnotRates";
import { prepareReadHumanArmKnots } from "./prepareReadHumanArmKnots";
import type { IHumanArmTrajectoryKnotRates } from "./IHumanArmTrajectoryKnotRates";
import { prepareReadHumanArmKnotPosition } from "./prepareReadHumanArmKnotPosition";
import type { IHumanArmTrajectoryReading } from "../solver/IHumanArmTrajectoryReading";
import { prepareHumanArmHermite } from "../kinematics/prepareHumanArmHermite";
import { prepareHumanArmTrajectoryEvaluate } from "../solver/prepareHumanArmTrajectoryEvaluate";
import { splitHumanArmWaypoints } from "../solver/splitHumanArmWaypoints";
import type { IHumanArmTrajectoryStretchGrid } from "./IHumanArmTrajectoryStretchGrid";
import type { IHumanArmTrajectoryStretchKnots } from "./IHumanArmTrajectoryStretchKnots";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";
import { placeHumanArmTrajectoryKnots } from "./placeHumanArmTrajectoryKnots";
import { isHumanArmTrajectoryStretchAdmitted } from "./isHumanArmTrajectoryStretchAdmitted";
import type { IHolds as IHumanArmSeedHolds } from "../clearance/human-arm-seed/IHolds";
import type { IOptimised as IHumanArmOptimiserOptimised } from "./human-arm-optimiser/IOptimised";
import { prepareOptimise } from "./human-arm-optimiser/prepareOptimise";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareHolds as humanArmSeedPrepareHolds } from "../clearance/human-arm-seed/prepareHolds";

/**
 * The knots' trajectory solved from a seed, and solved again only where the
 * knots are too few for the trajectory between them.
 *
 * The knots stay few, TrajOpt's few timesteps, and the solver reads them
 * alone: each convexification evaluates and linearises the model at the
 * knots, with continuous casts over the intervals between them (TrajOpt's
 * timesteps and casts, Schulman et al. 2014, section V; drake's
 * `KinematicTrajectoryOptimization` likewise places its path constraints at
 * chosen path parameters, `AddPathPositionConstraint(lb, ub, s)` in
 * `planning/trajectory_optimization/kinematic_trajectory_optimization.cc`
 * at commit a09e1934c7ef). The trajectory played between the knots is their
 * quintic interpolant on the rates the playback takes
 * (`prepareBoundedHumanArmKnotRates`), read once on the frame grid after
 * each solve, and that reading admits or refuses the path played at every
 * instant. Where it fails on the trajectory between knots (a swept reading, or
 * any term at a frame strictly between two knots), the knots lack the
 * freedom to route the trajectory there: each such interval is split at its
 * middle frame, and the path is solved on, warm, from its own played trajectory
 * carried onto the knots at the penalty it reached, every other interval as
 * it was (trajopt subdivides only the interval its longest valid segment
 * exceeds; Schulman et al. 2013, section V). A failure at the knots
 * themselves is the problem's, and no knot is added for it. Each pass halves
 * the intervals it splits and an interval of one frame is never split, so the
 * passes are at most the base-two logarithm of the longest interval's
 * frames.
 *
 * The casts between two knots read the hull of the two poses, which the
 * quintic between them can leave; and the knots' rates follow their
 * positions. Where the knots alone end refused, the solve runs again from
 * the same seed reading the knots' interpolant on every frame between them
 * (`prepareReadHumanArmKnots`: each knot's position, velocity and
 * acceleration the subproblem's variables, the grid's rows carried onto
 * them), which admits or refuses the span as the planner did before the
 * knots were read alone.
 * Parameter grid: The grid.
 * Parameter from: The knots the seed stands on.
 * Parameter seed: Each arm's coordinates at each knot.
 * Parameter penalty: The penalty to start at; the optimiser's own when absent.
 * Parameter pinned: The solved hold poses. If present, each new hold knot is also
 * solved before its position is fixed.
 * Parameter evaluateFine: The full evaluator already prepared on `grid.fine`,
 * when available.
 * Returns: The solve's end, on the knots it ended on.
 */
export function optimiseHumanArmTrajectoryStretch(
  grid: IHumanArmTrajectoryStretchGrid,
  from: IHumanArmTrajectoryStretchKnots,
  seed: number[][][],
  penalty?: number,
  pinned?: IHumanArmSeedHolds,
  evaluateFine?: ReturnType<typeof prepareHumanArmTrajectoryEvaluate>,
): IHumanArmTrajectoryStretchSolution {
  const evaluate:
    | ReturnType<typeof prepareHumanArmTrajectoryEvaluate>
    | undefined =
    !from.context.still && grid.fine.n > from.context.n
      ? (evaluateFine ?? prepareHumanArmTrajectoryEvaluate(grid.fine))
      : undefined;
  const alone: IHumanArmTrajectoryStretchSolution = solve(
    grid,
    from,
    seed,
    penalty,
    pinned,
    false,
    evaluate,
  );
  return isHumanArmTrajectoryStretchAdmitted(alone)
    ? alone
    : solve(grid, from, seed, penalty, pinned, true, evaluate);
}

/**
 * One refinement of a stretch's knots (`optimise`): the solver reading the
 * knots alone, or the knots' interpolant on every frame of the grid
 * (`dense`).
 */
function solve(
  grid: IHumanArmTrajectoryStretchGrid,
  from: IHumanArmTrajectoryStretchKnots,
  seed: number[][][],
  penalty: number | undefined,
  pinned: IHumanArmSeedHolds | undefined,
  dense: boolean,
  evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> | undefined,
): IHumanArmTrajectoryStretchSolution {
  let at: IHumanArmTrajectoryStretchKnots = from;
  // Read alone, the knots' rates are the playback's own, so the trajectory
  // read on the frame grid is the trajectory played.
  function knotRates(
    on: IHumanArmTrajectoryStretchKnots,
    answer: IHumanArmOptimiserOptimised,
  ): IHumanArmOptimiserOptimised {
    return !dense && !on.context.still && grid.fine.n > on.context.n
      ? {
          ...answer,
          rates: prepareBoundedHumanArmKnotRates(on.context)(answer.x),
        }
      : answer;
  }
  let solved: IHumanArmOptimiserOptimised = knotRates(
    at,
    prepareOptimise(
      at.context,
      dense ? grid.fine : undefined,
      pinned,
    )(seed, penalty),
  );
  let played: IHumanArmTrajectoryReading;
  for (;;) {
    const knotted: boolean = !at.context.still && grid.fine.n > at.context.n;
    const x: number[][][] = knotted
      ? prepareReadHumanArmKnots(
          at.context.times,
          grid.fine.times,
        )(solved.x, solved.rates)
      : solved.x;
    // Read alone, the knots leave the trajectory between them to the frame
    // grid's reading. Read densely, the solve read the trajectory's terms on
    // the grid already and only its pairs at the knots: the grid's
    // reading certifies its point and reverse-corner contacts before it
    // admits the trajectory or attributes a refusal only to its pace.
    // Refinement starts on knots, so every knotted pass has an evaluator.
    const evaluation: IHumanArmTrajectoryModelEvaluation =
      knotted &&
      (!dense ||
        solved.evaluation.placement.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
        ? evaluate!(x)
        : solved.evaluation;
    played = { x, evaluation };
    if (!knotted || evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
      break;
    const knots: number[] = at.knots;
    // Each interval whose trajectory fails between its knots past the
    // tolerance: one of whose sweeps fails (the reading keeps an
    // interval's sweeps by its first knot), or one with a failing frame
    // strictly inside it. One of a single frame cannot be split.
    const affected: number[] = [];
    knots.forEach((g: number, i: number): void => {
      if (i + 1 >= knots.length || knots[i + 1]! - g < 2) return;
      let fails: boolean = evaluation.swept.some((arm) =>
        (arm[g] ?? []).some(
          (sweep) =>
            1000 * (sweep.lower - sweep.clear) >
            HUMAN_ARM_TRAJECTORY_TOLERANCE,
        ),
      );
      for (let h: number = g + 1; h < knots[i + 1]!; ++h)
        if (evaluation.failing[h]) fails = true;
      if (fails) affected.push(i);
    });
    if (affected.length === 0) break;
    const next: IHumanArmTrajectoryStretchKnots = placeHumanArmTrajectoryKnots(
      grid,
      splitHumanArmWaypoints(knots, [...affected]),
    );
    // The played trajectory carried onto the new knots: each new knot's
    // position, velocity and acceleration read on the old knots' quintics,
    // so the solve continues from the trajectory it ended on.
    const before: readonly number[] = at.context.times;
    const rates: IHumanArmTrajectoryKnotRates | undefined = solved.rates;
    const values: number[][][][] = solved.x.map(
      (arm: number[][], a: number): number[][][] => {
        if (rates === undefined) {
          const curve: ReturnType<typeof prepareHumanArmHermite> =
            prepareHumanArmHermite(before, arm);
          return next.knots.map((g: number): number[][] => [
            curve(grid.grid[g]!).coordinates,
          ]);
        }
        const read: ReturnType<typeof prepareReadHumanArmKnotPosition> =
          prepareReadHumanArmKnotPosition(
            before,
            arm,
            rates.velocities[a]!,
            rates.accelerations[a]!,
          );
        return next.knots.map((g: number): number[][] =>
          read(grid.grid[g]!),
        );
      },
    );
    const carried: number[][][] = values.map(
      (arm: number[][][]): number[][] =>
        arm.map((v: number[][]): number[] => v[0]!),
    );
    at = next;
    if (pinned !== undefined)
      pinned = humanArmSeedPrepareHolds(
        at.problem,
        at.context,
        before,
        pinned,
      )(carried);
    solved = knotRates(
      at,
      prepareOptimise(
        at.context,
        dense ? grid.fine : undefined,
        pinned,
      )(
        carried,
        solved.penalty,
        !dense || rates === undefined
          ? undefined
          : {
              velocities: values.map((arm: number[][][]): number[][] =>
                arm.map((v: number[][]): number[] => v[1]!),
              ),
              accelerations: values.map((arm: number[][][]): number[][] =>
                arm.map((v: number[][]): number[] => v[2]!),
              ),
            },
      ),
    );
  }
  return {
    ...at,
    ...solved,
    played,
    ...(pinned === undefined ? {} : { pinned }),
  };
}
