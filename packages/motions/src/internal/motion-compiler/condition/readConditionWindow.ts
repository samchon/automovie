import type {
  IAutoMovieMotionCondition,
  IAutoMovieMotionConditionVerdict,
} from "@automovie/interface";

import type { MovementError } from "../movement/MovementError";
import type { MovementResult } from "../movement/MovementResult";
import { refuseMovement } from "../movement/refuseMovement";
import type { IMotionConditionReads } from "./IMotionConditionReads";

/**
 * Read the seconds a condition is judged over, refusing a window that does not
 * run forward.
 *
 * @param last The last second when the condition states none.
 */
export function readConditionWindow(
  { from = 0, to }: Pick<IAutoMovieMotionCondition, "from" | "to">,
  reads: Pick<IMotionConditionReads, "instant">,
  path: string,
  last: number = Infinity,
): MovementResult<IAutoMovieMotionConditionVerdict.IInterval> {
  const first: MovementResult<number> = reads.instant(from, `${path}.from`);
  const final: MovementResult<number> =
    to === undefined
      ? { success: true, value: last }
      : reads.instant(to, `${path}.to`);
  const errors: MovementError[] = [first, final].flatMap(
    (read: MovementResult<number>): readonly MovementError[] =>
      read.success ? [] : read.errors,
  );
  if (!first.success || !final.success)
    return { success: false, value: null, errors };
  if (final.value > first.value && final.value - first.value < Infinity)
    return { success: true, value: { from: first.value, to: final.value } };
  return refuseMovement<IAutoMovieMotionConditionVerdict.IInterval | null>(
    {
      kind: "temporal",
      path: `${path}.to`,
      value: final.value,
      expected: "a film second after the first one judged",
      feasible: {
        kind: "range",
        minimum: first.value,
        maximum: null,
        unit: "s",
      },
      reason: "The condition has no bounded window to judge.",
      fix: "State a finite last second after the first.",
    },
    null,
  );
}
