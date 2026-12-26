import type { ICurveTrack } from "./ICurveTrack";
import type { ITrackJump } from "./ITrackJump";
import { compareSides } from "./compareSides";

/** The knots of a track at which a value or a rate differs by more than rounding from one side to the other. */
export function trackJumps(
  { width, knots, stretches }: ICurveTrack,
): readonly ITrackJump[] {
  return stretches.slice(1).flatMap((right, index) => {
    const left = stretches[index]!;
    const apart = compareSides(
      width,
      { ...left, first: 0 },
      { ...right, first: 0 },
    );
    const breaks: boolean = apart.value > apart.valueSpan;
    return !breaks && apart.rate <= apart.rateSpan
      ? []
      : [{ second: knots[index + 1]!, breaks }];
  });
}
