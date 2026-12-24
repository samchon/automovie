import type { ICurveTrack } from "./ICurveTrack";
import { compareSides } from "./compareSides";

/** The knots of a track at which a value or a rate differs by more than rounding from one side to the other. */
export function trackJumps(
  { width, knots, stretches }: ICurveTrack,
): readonly number[] {
  return stretches.slice(1).flatMap((right, index) => {
    const left = stretches[index]!;
    const apart = compareSides(
      width,
      { ...left, first: 0 },
      { ...right, first: 0 },
    );
    return apart.value <= apart.valueSpan && apart.rate <= apart.rateSpan
      ? []
      : [knots[index + 1]!];
  });
}
