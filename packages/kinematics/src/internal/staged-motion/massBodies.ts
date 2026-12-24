import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { massGroup } from "../frame-reading/massGroup";
import { holdsAt } from "./holdsAt";
import { isStill } from "./isStill";

/**
 * Numbers of the bodies whose masses count at some second of a motion when the common mass of
 * some of them is asked: these and all that they carry then.
 *
 * What a body carries grows only where a relation begins. A share that changes is taken as
 * one between 0 and 1, so both sides count as carriers.
 */
export function massBodies(
  motion: IAutoMovieStagedMotion,
  bodies: Int32Array,
): ReadonlySet<number> {
  const seconds: ReadonlySet<number> = new Set([
    motion.interval.start,
    ...motion.relations.map(({ interval }) => interval.start),
  ]);
  return new Set(
    [...seconds].flatMap((second) => {
      const holding = motion.relations.filter(({ interval }) =>
        holdsAt(interval, second, "right"),
      );
      return massGroup(
        holding.map(({ a, b, lead }) => ({
          a,
          b,
          lead: lead < 0 ? 1 : shareOf(motion.curves[lead]!),
        })),
        bodies,
      );
    }),
  );
}

function shareOf(
  { coefficients, width, repeats }: IAutoMovieStagedCurve,
): number {
  return !repeats && isStill(coefficients, width) ? coefficients[0]! : 0.5;
}
