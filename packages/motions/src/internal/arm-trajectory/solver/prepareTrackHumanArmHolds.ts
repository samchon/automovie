import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../human-arm-trajectory-model/IEvaluation";
import { prepareHumanArmTrajectoryContactCircle } from "../prepareHumanArmTrajectoryContactCircle";
import { HUMAN_ARM_COORDINATE_RATES } from "../timing/HUMAN_ARM_COORDINATE_RATES";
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
 * prescribed effector path. Repair missed contacts locally first. A limiting
 * speed violation can couple the incoming elbow branch to later failures.
 * Retain admitted poses outside the affected span. Even a fixed hand attitude
 * can exhaust the incoming elbow branch. Continue backwards from the last cue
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
    if (!verdict.placementFailing.some((failed, k) => failed && prescribed(k)))
      return laid;
    // A speed constraint on the incoming branch can force a different
    // approach. Otherwise keep the nearest contact solution and repair
    // its joins before considering more distant swivel components.
    if (verdict.worst.term !== "speed") {
      const local = retrace(laid, verdict, false);
      if (local !== laid) return local;
    }
    return retrace(laid, verdict, true);
  };
  function retrace(
    laid: IAdmittedHumanArmTrajectory,
    verdict: IHumanArmTrajectoryModelEvaluation,
    coupled: boolean,
  ): IAdmittedHumanArmTrajectory {
    const x: number[][][] = laid.read.x.map((arm: number[][]): number[][] => [
      ...arm,
    ]);
    const changed: boolean[] = new Array<boolean>(c.n).fill(false);
    const last: number = c.open ? c.n - 1 : c.n - 2;
    for (let g: number = 1; g <= last; ++g) {
      if (
        !(coupled ? verdict.failing[g] : verdict.placementFailing[g]) ||
        !prescribed(g)
      )
        continue;
      let end: number = g;
      if (verdict.placementFailing[g]) {
        while (
          end < last &&
          verdict.placementFailing[end +
          1] &&
          prescribed(end + 1)
        )
          ++end;
      } else {
        // Rejoining the old branch between a fast step and a missed
        // contact can force the same jump. Stop at the last failing key.
        for (let k: number = g + 1; k <= last && prescribed(k); ++k)
          if (verdict.failing[k]) end = k;
      }
      const startStep: number = prescribed(g - 1) ? g - 1 : g;
      const stopStep: number = prescribed(end + 1) ? end + 1 : end;
      for (let a: number = 0; a < x.length; ++a) {
        const arm: number[][] = x[a]!;
        const original: number[][] = laid.read.x[a]!;
        function fits(
          left: readonly number[],
          right: readonly number[],
          k: number,
        ): boolean {
          const duration: number = c.times[k + 1]! - c.times[k]!;
          return c.free[a]!.every((d: number): boolean =>
            Math.abs(right[d]! - left[d]!) <= duration * HUMAN_ARM_COORDINATE_RATES[d]!,
          );
        }
        function track(direction: 1 | -1): boolean {
          const first: number = direction === 1 ? g : end;
          for (let k: number = first; k >= g && k <= end; k += direction) {
            const from: number = k - direction;
            const q: number[] | undefined = k === first &&
              (direction === -1 || !prescribed(from))
              ? entered(a, k, laid.read.x)
              : prepareHumanArmTrajectoryContactCircle(c, a, k, from)(
                  arm[from]!,
                  !coupled ? undefined : (
                    candidate: readonly number[],
                  ): boolean =>
                    fits(arm[from]!, candidate, Math.min(k, from)),
                )[0];
            if (q === undefined) return false;
            arm[k] = q;
          }
          // A probe can stay within pace while the elbow changes branch.
          // Even the mean joint rate must fit between prescribed instants,
          // including both joins. Free transports can still be retimed.
          for (let k: number = startStep; k < stopStep; ++k) {
            if (fits(arm[k]!, arm[k + 1]!, k)) continue;
            if (direction === -1 || k < g) return false;
            // Refit the offending key from its successor first. Reversing
            // the whole hold can move the jump to the incoming shoulder.
            const q: number[] | undefined = prepareHumanArmTrajectoryContactCircle(c, a, k, k + 1)(
              arm[k + 1]!,
              (candidate: readonly number[]): boolean =>
                fits(candidate, arm[k + 1]!, k) &&
                (k === startStep || fits(arm[k - 1]!, candidate, k - 1)),
            )[0];
            if (q === undefined) return false;
            arm[k] = q;
          }
          return true;
        }
        // A single cue without an incoming hold already used its own
        // configuration as the reference in the forward direction.
        if (!track(1) && ((g === end && startStep === g) || !track(-1))) {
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
    if (!admitted && evaluation.placement.value > verdict.placement.value)
      return laid;
    // The original reader computes its rates lazily from the old poses.
    // Publish the very same rates used by the replacement playback.
    const rates: ReturnType<typeof bounded> = bounded(x);
    const { problem, mirrored, of, context, evaluate } = laid.read;
    return {
      trajectories: solved(x, rates).trajectories,
      admitted,
      refused: admitted ? "" : evaluation.worst.term,
      read: {
        problem,
        ...(mirrored ? { mirrored } : {}),
        of,
        context,
        evaluate,
        x,
        rates,
        evaluation,
      },
    };
  }
}
