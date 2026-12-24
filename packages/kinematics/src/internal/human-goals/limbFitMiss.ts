import type { prepareLimbFit } from "../human-action/prepareLimbFit";

/**
 * How far a limb fit is from being admitted, zero when it is.
 *
 * The squares of the endpoint's miss and of every joint's excess add up, so a
 * search sees each joint come back into its range.
 */
export function limbFitMiss(
  result: ReturnType<NonNullable<ReturnType<typeof prepareLimbFit>>>,
): number {
  if (result.success) return 0;
  if (!result.value) return Infinity;
  const { positionErrorMetres, limits } = result.value.observation;
  const miss: number = limits.reduce(
    (sum, { excessDegrees }) => sum + excessDegrees ** 2,
    (positionErrorMetres / REACH) ** 2,
  );
  return Math.max(Number.EPSILON, miss);
}

/** The endpoint error that the limb fit still admits, metres. */
const REACH: number = 0.001;
