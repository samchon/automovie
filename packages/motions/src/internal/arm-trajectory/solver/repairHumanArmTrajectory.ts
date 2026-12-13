import type { IAutoMovieMotionError } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareSeed } from "../clearance/human-arm-seed/prepareSeed";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import type { IHumanArmTrajectoryKnotRates } from "../timing/IHumanArmTrajectoryKnotRates";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { IHumanArmTrajectoryReading } from "./IHumanArmTrajectoryReading";
import { repairHumanArmTransport } from "./repairHumanArmTransport";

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
  let rates: IHumanArmTrajectoryKnotRates | undefined;
  let quadratic: IAutoMovieMotionError.IQuadraticTermination | undefined;

  type IWindow = { from: number; to: number };
  // Leave one movable station beside a defect before the fixed join, then
  // include its neighbouring intervals if a first repair cannot join.
  for (const margin of [2, 4]) {
    const windows: IWindow[] = [];
    for (let k: number = 0; k < fine.n; ++k) {
      if (!failed[k]) continue;
      const from: number = Math.max(0, k - margin);
      const to: number = Math.min(fine.n - 1, k + margin);
      const previous: IWindow | undefined = windows.at(-1);
      if (previous === undefined || previous.to < from)
        windows.push({ from, to });
      else previous.to = to;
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
      const seed: number[][][] = x.map((arm: number[][]): number[][] => arm.slice(from, to + 1));
      const free: boolean = !open &&
        local.sites.every((sites) => !sites.slice(1, -1).some((site) => site !== undefined));
      // A moving knot has three blocks of variables, a moving station one.
      if (free && !pace && local.n - 2 > 3) {
        rates ??= prepareBoundedHumanArmKnotRates(fine)(trajectory.read.x);
        const route: number[][][] | undefined = repairHumanArmTransport(local, seed, rates, from);
        if (route !== undefined) {
          for (let a: number = 0; a < x.length; ++a)
            for (let k: number = from + 1; k < to; ++k)
              x[a]![k] = route[a]![k - from]!;
          continue;
        }
      }
      const optimise: ReturnType<typeof prepareOptimise> = prepareOptimise(local);
      let answer: ReturnType<typeof optimise> = optimise(seed);
      const originalQuadratic = answer.quadratic;
      // An obstacle can separate the endpoints' clear configurations into
      // different local basins. Try the existing OMPL seed only in a free
      // transport. A hold carries task constraints the sampler cannot change.
      if (
        answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE &&
        free
      ) {
        const pinned: (number[][] | undefined)[] = new Array(local.n);
        pinned[local.n - 1] = local.back;
        answer = optimise(prepareSeed(local, local)(pinned));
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
      if (full) break;
      continue;
    }
    const checked: IEvaluation = trajectory.read.evaluate(x);
    if ((pace ? checked.worst : checked.placement).value <= HUMAN_ARM_TRAJECTORY_TOLERANCE)
      return { reading: { x, evaluation: checked } };
    if (full) break;
  }
  return quadratic === undefined ? {} : { quadratic };
}

/** A geometrically feasible path or the solver finding if a trial stopped. */
interface IRepairOutcome {
  readonly reading?: IHumanArmTrajectoryReading;
  readonly quadratic?: IAutoMovieMotionError.IQuadraticTermination;
}
