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
 * that hold is tracked again. A spherical hold can exhaust the incoming
 * branch at the wrist limit. Continue it backwards from the final grip
 * before discarding the path. Evaluate both arms together at every join.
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
    const last: number = c.open ? c.n - 1 : c.n - 2;
    for (let g: number = 1; g <= last; ++g) {
      if (!verdict.failing[g] || !prescribed(g)) continue;
      let end: number = g;
      while (end < last && prescribed(end + 1)) ++end;
      for (let a: number = 0; a < x.length; ++a) {
        const arm: number[][] = x[a]!;
        const original: number[][] = laid.read.x[a]!;
        function track(direction: 1 | -1): boolean {
          const first: number = direction === 1 ? g : end;
          for (let k: number = first; k >= g && k <= end; k += direction) {
            const from: number = k - direction;
            const q: number[] | undefined = k === first &&
              (direction === -1 || !prescribed(from))
              ? entered(a, k, laid.read.x)
              : prepareHumanArmTrajectoryContactCircle(c, a, k, from)(arm[from]!)[0];
            if (q === undefined) return false;
            arm[k] = q;
          }
          return true;
        }
        if (!track(1) &&
          (c.sites[a]![g]?.freedom?.type !== "sphere" || !track(-1))) {
          for (let k: number = g; k <= end; ++k) arm[k] = original[k]!;
          continue;
        }
        changed.fill(true, g, end + 1);
      }
      g = end;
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
    if (!admitted && evaluation.placement.value > verdict.placement.value &&
      evaluation.violation >= verdict.violation) return laid;
    // The original reader computes its rates lazily from the old poses.
    // Publish the very same rates used by the replacement playback.
    const rates: ReturnType<typeof bounded> = bounded(x);
    const { problem, mirrored, of, context, evaluate } = laid.read;
    return {
      trajectories: solved(x, rates).trajectories,
      admitted,
      refused: admitted ? "" : evaluation.worst.term,
      read: { problem, ...(mirrored ? { mirrored } : {}), of, context, evaluate, x, rates, evaluation },
    };
  };
}
