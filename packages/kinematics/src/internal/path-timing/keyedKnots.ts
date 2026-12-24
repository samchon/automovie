import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IKeyedAnchor } from "./IKeyedAnchor";
import type { IKeyedKnot } from "./IKeyedKnot";
import type { IKeyedPart } from "./IKeyedPart";
import { keyedPart } from "./keyedPart";

/**
 * The places behind one stated second up to the next one, with the rests between both.
 *
 * What is left of the time after all pauses is divided by the shares of the parts.
 */
export function keyedKnots(
  first: IKeyedAnchor,
  last: IKeyedKnot,
  all: readonly AutoMovieKinematicsPathTiming.IRest[],
): readonly IKeyedKnot[] {
  const { rests, waits, shares }: IKeyedPart = keyedPart(first, last.at, all);
  const moving: number = last.second - first.second - waits;
  const knots: IKeyedKnot[] = [];
  let second: number = first.second + first.wait;
  if (first.wait > 0) knots.push({ at: first.at, second, rate: 0 });
  rests.forEach(({ at, seconds }: AutoMovieKinematicsPathTiming.IRest, part: number): void => {
    second += moving * shares[part];
    knots.push({ at, second, rate: 0 });
    if (seconds === 0) return;
    second += seconds;
    knots.push({ at, second, rate: 0 });
  });
  knots.push({ at: last.at, second: last.second, rate: last.rate });
  return knots;
}
