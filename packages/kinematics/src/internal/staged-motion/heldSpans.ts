import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IHeldSpan } from "./IHeldSpan";
import { holdsAt } from "./holdsAt";
import { writtenCurves } from "./writtenCurves";

/**
 * Cut an interval where a body or one that carries it changes its holder. The seconds in
 * which the body does not exist are left out.
 *
 * An interval without length has a span for each side of its second, because another
 * placement may hold on each.
 */
export function heldSpans(
  motion: IAutoMovieStagedMotion,
  body: number,
  interval: IAutoMovieMotionInterval,
): readonly IHeldSpan[] {
  if (interval.start < interval.end)
    return during(motion, body, interval, ["right", "left"]);
  return (["left", "right"] as const).flatMap((side) =>
    during(motion, body, interval, [side, side]),
  );
}

function during(
  motion: IAutoMovieStagedMotion,
  body: number,
  { start, end }: IAutoMovieMotionInterval,
  sides: IHeldSpan["sides"],
): readonly IHeldSpan[] {
  return motion.bodies[body]!.placements.flatMap(
    (placement): readonly IHeldSpan[] => {
      const interval: IAutoMovieMotionInterval = {
        start: Math.max(start, placement.interval.start),
        end: Math.min(end, placement.interval.end),
      };
      if (
        start < end ? interval.start >= interval.end : !holdsAt(placement.interval, start, sides[0])
      )
        return [];
      const curves = writtenCurves(motion, body, placement);
      if (curves.carrier < 0) return [{ interval, sides, chain: [curves] }];
      return during(motion, curves.carrier, interval, sides).map((span) => ({
        ...span,
        chain: [...span.chain, curves],
      }));
    },
  );
}
