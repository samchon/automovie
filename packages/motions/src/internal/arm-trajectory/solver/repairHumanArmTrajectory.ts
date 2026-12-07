import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { ISolved as IHumanArmTrajectorySolved } from "../human-arm-trajectory/ISolved";
import { windowHumanArmTrajectoryContext } from "../kinematics/windowHumanArmTrajectoryContext";
import { prepareOptimise } from "../timing/human-arm-optimiser/prepareOptimise";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import type { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";

/**
 * Repair interior defects on the laid trajectory's own frame grid. The ends of
 * each repair keep their original coordinates and their neighbours beyond
 * them. Every frame of a candidate is admitted again on the original grid,
 * including the joins and the law's pace.
 *
 * Parameter fine: The action's geometry on the trajectory's frame grid.
 * Parameter trajectory: The laid trajectory the model refused, with its
 *   reading.
 * Parameter tracked: The trajectory with its prescribed holds tracked, where
 *   tracking moved any frame; its frames seed the widest attempt.
 * Parameter solvedAt: The plan on that grid, at every frame's coordinates.
 * Returns: The plan; none where a defect sits at an end, the windows cover
 *   half the grid or more, or no margin's repair is admitted.
 */
export function repairHumanArmTrajectory(
  fine: IHumanArmTrajectoryModelContext,
  trajectory: IAdmittedHumanArmTrajectory,
  tracked: number[][][] | undefined,
  solvedAt: ReturnType<typeof prepareHumanArmTrajectorySolved>,
): IHumanArmTrajectorySolved | undefined {
  const failed: readonly boolean[] | undefined =
    trajectory.read.evaluation?.failing;
  if (failed === undefined || fine.still || failed[0] || failed[fine.n - 1])
    return undefined;

  type IWindow = { from: number; to: number };
  // Start with two frames around a defect, leaving a movable neighbour
  // before the fixed join. A distinct tracked branch can start a wider
  // final attempt with enough room to join the laid trajectory at both ends.
  const margins: readonly number[] = tracked === undefined ? [2, 4] : [2, 4, 8];
  for (const margin of margins) {
    const windows: IWindow[] = [];
    for (let k: number = 1; k + 1 < fine.n; ++k) {
      if (!failed[k]) continue;
      const from: number = Math.max(0, k - margin);
      const to: number = Math.min(fine.n - 1, k + margin);
      const previous: IWindow | undefined = windows.at(-1);
      if (previous === undefined || previous.to < from)
        windows.push({ from, to });
      else previous.to = to;
    }
    const frames: number = windows.reduce(
      (count: number, window: IWindow): number =>
        count + window.to - window.from + 1,
      0,
    );
    if (frames === 0 || 2 * frames >= fine.n) return undefined;

    const x: number[][][] = trajectory.read.x.map(
      (arm: number[][]): number[][] => [...arm],
    );
    let complete: boolean = true;
    for (const { from, to } of windows) {
      const selected: number[] = Array.from(
        { length: to - from + 1 },
        (_, i: number): number => from + i,
      );
      const window: IHumanArmTrajectoryModelContext | undefined = windowHumanArmTrajectoryContext(
        fine,
        selected,
        false,
      );
      if (window === undefined) {
        complete = false;
        break;
      }
      const local: IHumanArmTrajectoryModelContext = {
        ...window,
        open: false,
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
      const seed: number[][][] =
        margin === 8 && tracked !== undefined
          ? x.map((arm: number[][], a: number): number[][] => [
              arm[from]!,
              ...tracked[a]!.slice(from + 1, to),
              arm[to]!,
            ])
          : x.map((arm: number[][]): number[][] => arm.slice(from, to + 1));
      const answer = prepareOptimise(local)(seed);
      if (answer.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
        complete = false;
        break;
      }
      for (let a: number = 0; a < x.length; ++a)
        for (let k: number = from + 1; k < to; ++k)
          x[a]![k] = answer.x[a]![k - from]!;
    }
    if (
      !complete ||
      trajectory.read.evaluate(x).worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE
    )
      continue;
    return solvedAt(x);
  }
  return undefined;
}
