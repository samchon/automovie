import type { IAutoMovieMotionError } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { buildHumanArmClearanceArcSeeds } from "../clearance/buildHumanArmClearanceArcSeeds";
import { prepareSeed } from "../clearance/human-arm-seed/prepareSeed";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { prepareHumanArmTrajectoryEvaluate } from "./prepareHumanArmTrajectoryEvaluate";

/**
 * Repair interior obstructions on the laid trajectory's own stations. The ends of
 * each repair keep their original coordinates and their neighbours beyond
 * them. Check all joins on the original grid. A clear path can still need
 * retiming outside the repaired window, so return its full pace reading.
 *
 * Parameter fine: The action's geometry on the trajectory's frame grid.
 * Parameter trajectory: The laid trajectory the model refused, with its
 *   reading.
 * Parameter pace: Include speeding intervals when the layout is free to change.
 * Returns: The repaired path when all placement constraints hold.
 */
export function repairHumanArmTrajectory(
  fine: IHumanArmTrajectoryModelContext,
  trajectory: IAdmittedHumanArmTrajectory,
  pace: boolean = false,
): IRepairOutcome {
  const evaluation: IEvaluation | undefined = trajectory.read.evaluation;
  if (evaluation === undefined || fine.still || fine.n < 3) return {};
  const failed: readonly boolean[] =
    pace ? evaluation.failing : evaluation.obstructed;
  let quadratic: IAutoMovieMotionError.IQuadraticTermination | undefined;

  type IWindow = { from: number; to: number };
  // Collect the indices of pinned stations (start, interior constrained sites,
  // and closed end) so the third pass can span only each obstructed free
  // sub-interval [p0, p1] instead of putting the entire trajectory into one
  // large SQP window.
  const pins: number[] = [0];
  for (let k: number = 1; k < fine.n - 1; ++k) {
    if (fine.sites.some((sites) => sites[k] !== undefined)) pins.push(k);
  }
  pins.push(fine.n - 1);

  const clearanceViolation = (ev: IEvaluation): number => {
    let worst: number = 0;
    for (let a: number = 0; a < ev.swept.length; ++a) {
      const armSwept = ev.swept[a];
      if (armSwept !== undefined) {
        for (const sweeps of armSwept) {
          if (sweeps === undefined) continue;
          for (const sweep of sweeps) {
            const v: number = (sweep.lower - sweep.clear) * 1000;
            if (v > worst) worst = v;
          }
        }
      }
      const armPairs = ev.pairs[a];
      if (armPairs !== undefined) {
        for (const pairAt of armPairs) {
          if (pairAt === undefined) continue;
          for (const pair of pairAt.deepest) {
            if (!pair.rested && pair.short > worst) worst = pair.short;
          }
        }
      }
    }
    return worst;
  };
  const hasClearanceObstruction = (ev: IEvaluation): boolean =>
    clearanceViolation(ev) > HUMAN_ARM_TRAJECTORY_TOLERANCE;

  // Pass 0 (margin 2): fast local neighbourhood polish around failing stations.
  // Pass 1 (margin 4): wider local polish (clears short boundary sweeps like
  //   poke/shove without expanding to a full sub-interval).
  // Pass 2 ("span"): each obstructed free sub-interval [p0, p1] between
  //   consecutive pinned site knots, running analytic homotopy-escape
  //   clearance-arc seeding (TrajOpt InitInfo::GIVEN_TRAJ) when local SQP on
  //   the seed still has a clearance/sweep obstruction, falling back to OMPL
  //   RRT-Connect only if analytic arcs still fail.
  for (const mode of [2, 4, "span"] as const) {
    const windows: IWindow[] = [];
    for (let k: number = 0; k < fine.n; ++k) {
      if (!failed[k]) continue;
      let from: number;
      let to: number;
      if (mode === "span") {
        from = 0;
        to = fine.n - 1;
        for (let p: number = 0; p + 1 < pins.length; ++p) {
          const p0: number = pins[p]!;
          const p1: number = pins[p + 1]!;
          if (k >= p0 && k <= p1) {
            from = p0;
            to = p1;
            break;
          }
        }
        // If the defect itself is on a pinned site, keep a small local bracket.
        if (from === to) {
          from = Math.max(0, k - 4);
          to = Math.min(fine.n - 1, k + 4);
        }
      } else {
        from = Math.max(0, k - mode);
        to = Math.min(fine.n - 1, k + mode);
      }
      const previous: IWindow | undefined = windows.at(-1);
      if (previous === undefined || previous.to < from)
        windows.push({ from, to });
      else previous.to = Math.max(previous.to, to);
    }
    if (windows.length === 0) return {};

    const x: number[][][] = trajectory.read.x.map(
      (arm: number[][]): number[][] => [...arm],
    );
    let complete: boolean = true;
    for (const { from, to } of windows) {
      const selected: number[] = Array.from(
        { length: to - from + 1 },
        (_, i: number): number => from + i,
      );
      const open: boolean = to === fine.n - 1 && fine.open;
      const window: IHumanArmTrajectoryModelContext | undefined = windowHumanArmTrajectoryContext(
        fine,
        selected,
        false,
        !open,
      );
      if (window === undefined) {
        complete = false;
        break;
      }
      const local: IHumanArmTrajectoryModelContext = {
        ...window,
        rest: x.map((arm: number[][]): number[] => arm[from]!),
        back: x.map((arm: number[][]): number[] => arm[to]!),
        beyond: {
          before:
            from === 0
              ? fine.beyond?.before
              : x.map((arm: number[][]): number[] => arm[from - 1]!),
          after:
            to === fine.n - 1
              ? fine.beyond?.after
              : x.map((arm: number[][]): number[] => arm[to + 1]!),
        },
      };
      const seed: number[][][] = x.map((arm: number[][]): number[][] =>
        arm.slice(from, to + 1),
      );
      const optimise: ReturnType<typeof prepareOptimise> = prepareOptimise(
        local,
      );
      let answer: ReturnType<typeof optimise> = optimise(seed);
      const originalQuadratic = answer.quadratic;
      const free: boolean =
        !open &&
        local.sites.every((sites): boolean =>
          sites.every(
            (site, k: number): boolean =>
              k === 0 || k === local.n - 1 || site === undefined,
          ),
        );
      if (
        answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE &&
        mode !== 2 &&
        hasClearanceObstruction(answer.evaluation)
      ) {
        const arcs: number[][][][] = buildHumanArmClearanceArcSeeds(
          local,
          seed,
          answer.evaluation,
        );
        if (arcs.length > 0) {
          const evalLocal = prepareHumanArmTrajectoryEvaluate(local);
          const ranked = arcs
            .map((arc: number[][][]) => {
              const ev: IEvaluation = evalLocal(arc);
              return { arc, evaluation: ev, clearance: clearanceViolation(ev) };
            })
            .sort((a, b) => {
              const aClear: number = a.clearance <= HUMAN_ARM_TRAJECTORY_TOLERANCE ? 0 : a.clearance;
              const bClear: number = b.clearance <= HUMAN_ARM_TRAJECTORY_TOLERANCE ? 0 : b.clearance;
              if (Math.abs(aClear - bClear) > 1e-6) return aClear - bClear;
              return a.evaluation.worst.value - b.evaluation.worst.value;
            });
          const cleanest = ranked[0]!;
          if (cleanest.evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
            answer = {
              x: cleanest.arc,
              evaluation: cleanest.evaluation,
              penalty: 0,
            };
          } else {
            const tried: ReturnType<typeof optimise> = optimise(cleanest.arc);
            if (tried.evaluation.worst.value < answer.evaluation.worst.value)
              answer = tried;
            if (
              answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE &&
              ranked.length > 1
            ) {
              const second: ReturnType<typeof optimise> = optimise(ranked[1]!.arc);
              if (second.evaluation.worst.value < answer.evaluation.worst.value)
                answer = second;
            }
          }
        }
        if (
          answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE &&
          free &&
          mode === "span"
        ) {
          const empty: undefined[] = new Array(local.n);
          const tried: ReturnType<typeof optimise> = optimise(
            prepareSeed(local, local)(empty),
          );
          if (tried.evaluation.worst.value < answer.evaluation.worst.value)
            answer = tried;
        }
      }
      if (answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
        quadratic ??= originalQuadratic ?? answer.quadratic;
        complete = false;
        break;
      }
      for (let a: number = 0; a < x.length; ++a)
        for (let k: number = from + 1; k < (open ? to + 1 : to); ++k)
          x[a]![k] = answer.x[a]![k - from]!;
    }
    // Widening a window that already covers the whole action would
    // repeat the same solve with the same end conditions and seed.
    const full: boolean =
      windows.length === 1 && windows[0]!.from === 0 && windows[0]!.to === fine.n - 1;
    if (!complete) {
      if (full && mode !== 2) break;
      continue;
    }
    const checked: IEvaluation = trajectory.read.evaluate(x);
    if ((pace ? checked.worst : checked.placement).value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
      return { reading: { x, evaluation: checked } };
    if (full && mode !== 2) break;
  }
  return quadratic === undefined ? {} : { quadratic };
}

/** A geometrically feasible path or the solver finding if a trial stopped. */
interface IRepairOutcome {
  readonly reading?: IHumanArmTrajectoryReading;
  readonly quadratic?: IAutoMovieMotionError.IQuadraticTermination;
}
