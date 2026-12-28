/** Whether two seconds differ by so little that they name one instant. */
export function isOneSecond(
  one: number,
  other: number,
  tolerance?: number,
): boolean {
  const floor: number =
    STEPS * Math.max(1, Math.abs(one), Math.abs(other)) * Number.EPSILON;
  const bound: number =
    tolerance !== undefined && tolerance > floor ? tolerance : floor;
  return Math.abs(other - one) <= bound;
}

/**
 * Steps between neighbouring binary64 seconds that still tell nothing of a rate, about 2e-10 s
 * within the first second.
 *
 * Seconds that two solves find for one instant lie a few thousand steps apart. A rate over less
 * than this many has fewer than six digits of its time, and a value that errs by a millionth of
 * its unit changes it by thousands.
 */
const STEPS: number = 1e6;
