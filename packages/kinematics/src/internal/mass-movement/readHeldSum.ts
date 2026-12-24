import type { IHeldControl } from "./IHeldControl";

/** Read a sum over unknown numbers at an answer. */
export function readHeldSum(
  { on, fixed }: IHeldControl.ISum,
  values: readonly number[],
): number {
  return on.reduce(
    (sum, [unknown, factor]) => sum + factor * values[unknown]!,
    fixed,
  );
}
