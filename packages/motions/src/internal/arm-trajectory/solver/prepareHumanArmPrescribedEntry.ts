import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import { prepareHumanArmTrajectoryContactCircle } from "../prepareHumanArmTrajectoryContactCircle";

/**
 * An arm's configuration at a prescribed hold's first frame: of the clear
 * swivels there, the one nearest the trajectory's own, by the squared distance
 * of their coordinates; the first of equals.
 *
 * Parameter c: The action's geometry on the trajectory's frame grid.
 * Returns: The reader, at an arm, the hold's first frame and the trajectory's
 *   coordinates; none where no swivel is clear.
 */
export function prepareHumanArmPrescribedEntry(
  c: IHumanArmTrajectoryModelContext,
): (
  a: number,
  k: number,
  x: readonly (readonly number[][])[],
) => number[] | undefined {
  return (
    a: number,
    k: number,
    x: readonly (readonly number[][])[],
  ): number[] | undefined => {
    const own: readonly number[] = x[a]![k]!;
    let best: number[] | undefined;
    let least: number = Infinity;
    for (const q of prepareHumanArmTrajectoryContactCircle(c, a, k)(own)) {
      let d: number = 0;
      for (let i: number = 0; i < q.length; ++i) d += (q[i]! - own[i]!) ** 2;
      if (d < least) {
        least = d;
        best = q;
      }
    }
    return best;
  };
}
