import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareHumanArmTrajectoryContactCircle } from "../prepareHumanArmTrajectoryContactCircle";
import type { prepareBoundedHumanArmKnotRates } from "../timing/prepareBoundedHumanArmKnotRates";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import { prepareHumanArmPrescribedEntry } from "./prepareHumanArmPrescribedEntry";
import { prepareHumanArmTrajectorySolved } from "./prepareHumanArmTrajectorySolved";

/**
 * A refused trajectory with its prescribed holds tracked frame by frame.
 *
 * A hold whose law prescribes the hand's pose at every instant (its site and
 * its asked attitude) leaves the arm one freedom an instant, the elbow's
 * swivel about the shoulder-wrist axis (Tolani, Goswami and Badler 2000,
 * section 3.2), so it is tracked, not optimised: the analytic fit at each
 * frame, its swivel the clear one nearest the frame before
 * (`prepareHumanArmTrajectoryContactCircle`), as an animation system tracks a
 * prescribed effector path. The trajectory's hold is that fit already; from
 * the first frame of a prescribed hold the trajectory fails at, the rest of
 * that hold is tracked again. A frame where no swivel clears the exact
 * attitude, or none within a step of the frame before, leaves the trajectory
 * as it was laid: the hold's task limits bound points within metres of the
 * asked frame, never the attitude exactly, so the optimiser may trade it
 * within them, and the trajectory's own reading refuses what they cannot hold.
 *
 * Parameter c: The action's geometry on the trajectory's frame grid.
 * Parameter prescribed: Whether every arm's site at a frame prescribes the
 *   hand's pose (`prepareHumanArmPrescribed`).
 * Parameter bounded: The knot rates' bound on that grid.
 * Returns: The reader, at the laid trajectory and the model's verdict on it,
 *   of the trajectory tracked and read again; the laid trajectory itself where
 *   the action is still, no hold changes, or a frame has no clear swivel.
 */
export function prepareTrackHumanArmHolds(
  c: IHumanArmTrajectoryModelContext,
  prescribed: (g: number) => boolean,
  bounded: ReturnType<typeof prepareBoundedHumanArmKnotRates>,
): (
  laid: IAdmittedHumanArmTrajectory,
  verdict: IHumanArmTrajectoryModelEvaluation,
) => IAdmittedHumanArmTrajectory {
  const entered: ReturnType<typeof prepareHumanArmPrescribedEntry> =
    prepareHumanArmPrescribedEntry(c);
  const solved: ReturnType<typeof prepareHumanArmTrajectorySolved> =
    prepareHumanArmTrajectorySolved(c, bounded);
  return (
    laid: IAdmittedHumanArmTrajectory,
    verdict: IHumanArmTrajectoryModelEvaluation,
  ): IAdmittedHumanArmTrajectory => {
    if (c.still) return laid;
    const x: number[][][] = laid.read.x.map((arm: number[][]): number[][] => [
      ...arm,
    ]);
    const changed: boolean[] = new Array<boolean>(c.n).fill(false);
    for (let g: number = 1; g < c.n; ++g) {
      if (!verdict.failing[g] || !prescribed(g)) continue;
      // The tracking leaves the hold's frame before; at the hold's first
      // frame, the clear swivel nearest the trajectory's own.
      let k: number = g;
      if (!prescribed(g - 1)) {
        for (let a: number = 0; a < x.length; ++a) {
          const clear: number[] | undefined = entered(a, k, x);
          // No swivel clears the exact asked pose: the trajectory stays as laid.
          if (clear === undefined) return laid;
          x[a]![k] = clear;
        }
        changed[k++] = true;
      }
      for (; k < c.n && prescribed(k); ++k) {
        for (let a: number = 0; a < x.length; ++a) {
          const next: number[] | undefined =
            prepareHumanArmTrajectoryContactCircle(c, a, k, k - 1)(
              x[a]![k - 1]!,
            )[0];
          // None clears the exact asked pose, or none within a step of the
          // frame before: the trajectory stays as laid.
          if (next === undefined) return laid;
          x[a]![k] = next;
        }
        changed[k] = true;
      }
      g = k;
    }
    if (!changed.some((flag: boolean): boolean => flag)) return laid;
    const evaluation: IHumanArmTrajectoryModelEvaluation = laid.read.evaluate(
      x,
      {
        reading: verdict,
        laid: changed,
      },
    );
    const admitted: boolean =
      evaluation.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE;
    return {
      trajectories: solved(x).trajectories,
      admitted,
      refused: admitted ? "" : evaluation.worst.term,
      read: { ...laid.read, x, evaluation },
    };
  };
}
