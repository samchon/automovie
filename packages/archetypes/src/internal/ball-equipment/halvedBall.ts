import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/**
 * A round body whose upper half mirrors its lower one.
 *
 * @param lower From the bottom to the middle, shares of the radius.
 */
export function halvedBall(
  lower: readonly (readonly [radius: number, rise: number])[],
): IDetailForm.Dress {
  return turnedForm([
    ...lower.map(([radius, rise]) => [radius, 0, rise] as const),
    ...[...lower].reverse().map(([radius, rise]) => [radius, 1, -rise] as const),
  ]);
}
