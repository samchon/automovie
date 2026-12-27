import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/**
 * A round body whose upper half mirrors its lower one.
 *
 * @param lower From the bottom to the middle: shares of the radius, and of half the height.
 */
export function halvedBall(
  lower: readonly (readonly [radius: number, rise: number])[],
): IDetailForm.Dress {
  return turnedForm([
    ...lower.map(([radius, rise]) => [radius, 0.5 * rise] as const),
    // Both halves share the middle.
    ...[...lower].reverse().slice(1).map(([radius, rise]) => [radius, 1 - 0.5 * rise] as const),
  ]);
}
