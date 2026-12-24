import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IKeyedAnchor } from "./IKeyedAnchor";
import type { IKeyedKnot } from "./IKeyedKnot";
import type { IKeyedPart } from "./IKeyedPart";
import { keyedPart } from "./keyedPart";

/**
 * The places behind one stated second up to the next one, with the rests between both.
 *
 * What is left of the time after all pauses is divided by the shares of the parts. Pauses that
 * fill the whole time are shortened to half of it, so that the way goes on.
 *
 * @param last The next stated second, with the pause that is over by then.
 * @param pause Seconds that the way stands at that place before it.
 */
export function keyedKnots(
  first: IKeyedAnchor,
  last: IKeyedKnot,
  all: readonly AutoMovieKinematicsPathTiming.IRest[],
  pause: number,
): readonly IKeyedKnot[] {
  const { rests, waits, shares }: IKeyedPart = keyedPart(first, last.at, all);
  const time: number = last.second - first.second;
  const stands: number = waits + pause;
  const kept: number = stands < time ? 1 : time / (2 * stands);
  const moving: number = time - kept * stands;
  const knots: IKeyedKnot[] = [];
  let second: number = first.second + kept * first.wait;
  if (first.wait > 0) knots.push({ at: first.at, second, rate: 0 });
  rests.forEach(
    (
      { at, seconds }: AutoMovieKinematicsPathTiming.IRest,
      part: number,
    ): void => {
      second += moving * shares[part];
      knots.push({ at, second, rate: 0 });
      if (seconds === 0) return;
      second += kept * seconds;
      knots.push({ at, second, rate: 0 });
    },
  );
  knots.push({
    at: last.at,
    second: last.second - kept * pause,
    rate: last.rate,
  });
  if (pause > 0) knots.push({ at: last.at, second: last.second, rate: 0 });
  return knots;
}
