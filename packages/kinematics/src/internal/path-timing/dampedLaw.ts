import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingPaceDamped,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { DURATION_CLOSENESS } from "./DURATION_CLOSENESS";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { forwardPieces } from "./forwardPieces";
import { refuseLongTime } from "./refuseLongTime";
import { refusePath } from "./refusePath";

/** Longest piece, in radians of the natural frequency. */
const LONGEST_PIECE = 1 / 4;

/**
 * A critically damped approach from a speed that is there to rest.
 *
 * What is left of the way is a line of the time times a falling exponential. It passes
 * the end when the speed at the begin is above the natural frequency times the way. It
 * never arrives, so it ends when what is left is what the greatest speed from rest goes
 * within the tolerance of a second. The last piece takes that up. Each piece has the
 * place and the speed of the law at both ends, and misses it between them by at most the
 * same rest.
 */
export function dampedLaw(
  { frequency }: IAutoMovieStagingPaceDamped,
  stretch: ITimingStretch,
  tolerance: number,
): IAutoMovieStagingResult<ITimingLaw> {
  const { from, to, start, end }: ITimingStretch = stretch;
  const pull: number = 2 * Math.PI * frequency;
  const length: number = to - from;
  if (end > 0)
    return refusePath({
      kind: "conflict",
      value: end,
      expected: "No speed at the end",
      reason: "A damped approach comes to rest at its end, and a speed is stated there.",
      fix: "Leave out the speed, or state another pace.",
    });
  if (start > pull * length * (1 + DURATION_CLOSENESS))
    return refusePath({
      kind: "missed",
      value: start,
      expected: `A change of the parameter of at most ${Number((pull * length).toPrecision(6))} per second at the begin`,
      reason: `At ${frequency} Hz a damped approach passes its end when it begins faster than ${Number((pull * length).toPrecision(6))} of the parameter per second, and it begins with ${Number(start.toPrecision(6))}.`,
      fix: "State a greater frequency, a lower speed at the begin or a longer way.",
    });
  const rest: number = (pull * tolerance) / Math.E;
  if (rest * Math.E >= 1)
    return refusePath({
      kind: "conflict",
      value: frequency,
      expected: `A frequency below ${Number((1 / (2 * Math.PI * tolerance)).toPrecision(6))} Hz`,
      reason: `At ${frequency} Hz the approach is over within the tolerance of ${tolerance} s.`,
      fix: "State a lower frequency or a smaller tolerance of the time.",
    });

  const bend: number = Math.max(0, 1 - start / (pull * length));
  const lnRest: number = AutoMovieGeometryMath.log(rest);
  let over: number;
  if (bend === 0) {
    over = -lnRest;
  } else {
    // g(x) = x - ln(1 + bend * x) + ln(rest) is strictly increasing and strictly convex on x > 0.
    // Starting from x0 = -ln(rest) where g(x0) < 0, Newton converges quadratically within pull * tolerance.
    const stop: number = 0.25 * pull * tolerance;
    over = -lnRest;
    for (let i: number = 0; i < 16; ++i) {
      const linear: number = 1 + bend * over;
      const g: number = over - AutoMovieGeometryMath.log(linear) + lnRest;
      const dg: number = (1 - bend + bend * over) / linear;
      const step: number = g / dg;
      over -= step;
      if (Math.abs(step) <= stop && g >= 0) break;
    }
  }
  // A cubic through the places and speeds at its ends misses by the fourth derivative, 3 at most, over 384.
  const count: number = Math.ceil(
    over / Math.min(LONGEST_PIECE, Math.sqrt(Math.sqrt(128 * rest))),
  );
  if (!Number.isSafeInteger(count) || 4 * count + 4 > 0xffff_ffff)
    return refusePath({
      kind: "range",
      value: frequency,
      expected: "A damped approach whose cubic coefficients fit in one array",
      reason: "At this frequency the requested timing precision needs too many pieces.",
      fix: "Use a higher frequency.",
    });
  const times: number[] = new Array<number>(count + 1);
  times[0] = 0;
  let first: number = 0;
  const coefficients: Float64Array = new Float64Array(4 * count);
  let place: number = to - length;
  let rate: number = pull * length * (1 - bend);
  for (let piece: number = 0; piece < count; ++piece) {
    // Keep the knot in turns until the duration is formed. Subtracting
    // rounded seconds would change the polynomial at short intervals.
    const last: number = (over * (piece + 1)) / count;
    times[piece + 1] = last / pull;
    const ends: boolean = piece === count - 1;
    let nextPlace: number = to;
    let nextRate: number = 0;
    if (!ends) {
      const decay: number = AutoMovieGeometryMath.exp(-last);
      nextPlace = to - length * ((1 + bend * last) * decay);
      nextRate = pull * length * ((1 - bend + bend * last) * decay);
    }
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * piece,
      (last - first) / pull,
      place,
      rate,
      nextPlace,
      nextRate,
    );
    first = last;
    place = nextPlace;
    rate = nextRate;
  }
  const least: number = over / pull;
  return {
    success: true,
    value: {
      least,
      most: null,
      scales: false,
      draw: (duration: number): ITimingPieces =>
        duration > least
          ? {
              times: [...times, duration],
              coefficients: [...coefficients, to, 0, 0, 0],
            }
          : duration < least
            ? forwardPieces(stretch, duration)
            : { times, coefficients: [...coefficients] },
      refuse: (duration: number): IAutoMovieStagingResult<never> =>
        refuseLongTime(duration, Infinity),
    },
  };
}
