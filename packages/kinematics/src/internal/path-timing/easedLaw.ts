import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingPaceEased,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IEasedStep } from "./IEasedStep";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { easedPieces } from "./easedPieces";
import { easedProduct } from "./easedProduct";
import { easedShare } from "./easedShare";
import { easedStep } from "./easedStep";
import { forwardPieces } from "./forwardPieces";
import { refusePath } from "./refusePath";

/**
 * The eased pace of one stretch: a part of one step, up to where its end is met.
 *
 * Speed at the end, time and share fix each other. With a stated share the speed follows
 * from the time, or the time from a stated speed. Without one the share follows from
 * both. In a time that is too long for the speed at the end it gets the greatest one that
 * this time allows. Where the speed at the begin alone would go past the end, it gives way
 * sooner.
 *
 * @param pace The pace with its numbers read. Without a peak it is fastest half way.
 */
export function easedLaw(
  { peak = 0.5, passes }: AutoMovieResolvedNumbers<IAutoMovieStagingPaceEased>,
  stretch: ITimingStretch,
  tolerance?: number,
): IAutoMovieStagingResult<ITimingLaw> {
  const { from, to, start, end }: ITimingStretch = stretch;
  const stepTolerance: number | undefined =
    tolerance !== undefined && tolerance > 0
      ? Math.min(1e-8, 0.01 * tolerance)
      : undefined;
  const shareTolerance: number | undefined =
    tolerance !== undefined && tolerance > 0
      ? Math.min(1e-9, 0.01 * tolerance)
      : undefined;
  const step: IEasedStep = easedStep(peak, stepTolerance);
  const length: number = to - from;
  const stated: number | null = passes ?? null;
  const beginning: number | null = start > 0 ? (2 * length) / start : null;
  if (stated === 1 && end > 0)
    return refusePath({
      kind: "conflict",
      value: end,
      expected: "A share below 1, or no speed at the end",
      reason: "The movement is stated to be over where its end is met, so it rests there. A speed is stated there too.",
      fix: "Leave out the share or the speed.",
    });
  const product: number = stated === null ? 0 : easedProduct(step, stated);
  const fixed: number | null = stated === null || end === 0
    ? null
    : (product * length) / (end + (product * start) / 2);
  const most: number | null = fixed ??
    (end > 0 ? (GREATEST_PRODUCT * length) / (end + 1.5 * start) : beginning);
  return {
    success: true,
    value: {
      least: fixed ?? 0,
      most,
      scales: start === 0 && end === 0,
      draw: (
        duration: number,
      ): ITimingPieces => {
        const way: number = length - (start * duration) / 2;
        if (way < -SPEED_ROUNDING * length)
          return forwardPieces(stretch, duration);
        const share: number =
          stated ??
          (end === 0
            ? 1
            : easedShare(
                step,
                Math.min(GREATEST_PRODUCT, (end * duration) / way),
                shareTolerance,
              ));
        return easedPieces(step, from, length, start, share, duration);
      },
      refuse: (duration: number): IAutoMovieStagingResult<never> => {
        const seconds: string = Number((most ?? 0).toPrecision(6)).toString();
        const asked: string = Number(duration.toPrecision(6)).toString();
        const greatest: number = (GREATEST_PRODUCT * (length - (start * duration) / 2)) / duration;
        return refusePath({
          kind: "missed",
          value: duration,
          expected: `At most ${seconds} s with these speeds at the ends`,
          reason: fixed !== null
            ? `The stated share and speed at the end give ${seconds} s, and ${asked} s are asked for.`
            : end > 0
              ? `The speed at the end needs at most ${seconds} s over this way, and ${asked} s are asked for. ${greatest > 0 ? `In that time ${Number(((100 * greatest) / end).toPrecision(4))} hundredths of the speed are the most.` : "In that time the speed at the begin alone goes past the end."}`
              : `The speed at the begin alone goes past the end after ${seconds} s, and ${asked} s are asked for.`,
          fix: "State a shorter time, a lower speed or a turning point before the end.",
        });
      },
    },
  };
}

/** Greatest speed at the end, times the time over the way, of a movement that only goes forward. */
const GREATEST_PRODUCT = 3;
