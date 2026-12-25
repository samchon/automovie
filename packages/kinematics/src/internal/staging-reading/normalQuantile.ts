import { AutoMovieGeometryMath as GeometryMath } from "@automovie/geometry";

/**
 * Turn an even draw from 0 to 1 into one of the normal law with mean 0 and deviation 1.
 *
 * It searches the place behind which the bell curve has the drawn share. The share behind a
 * place falls and is convex on the upper side, so the steps of Newton from the middle never
 * pass the place, and they end when a step no longer rises. The lower side is the mirror
 * image. The draw stands for the middle of its step, so 0 gives a finite number.
 *
 * @reference George Marsaglia, Evaluating the Normal Distribution, Journal of Statistical
 *   Software 11 (4), 2004, doi:10.18637/jss.v011.i04: the series about the middle.
 * @reference Abramowitz and Stegun, Handbook of Mathematical Functions, 26.2.11 and 26.2.14:
 *   the same series, and the continued fraction of the tail.
 */
export function normalQuantile(draw: number): number {
  const share: number = draw < 0.5 ? draw + HALF_STEP : 1 - draw - HALF_STEP;
  let place: number = 0;
  for (;;) {
    const height: number = HEIGHT * GeometryMath.exp((-place * place) / 2);
    const next: number = place + (shareBehind(place, height) - share) / height;
    if (!(next > place)) break;
    place = next;
  }
  return draw < 0.5 ? -place : place;
}

/** Half the step between two neighbours among the even draws from 0 to 1, two to the power of -54. */
const HALF_STEP: number = 5.551115123125783e-17;

/** Height of the bell curve in its middle, `1 / √(2π)`. */
const HEIGHT: number = 0.3989422804014327;

/** From here on the continued fraction is the more exact of both forms of the tail. */
const FAR: number = 3;

/** Terms of the continued fraction. */
const TERMS: number = 64;

/** The share of the bell curve behind a place on the upper side, from its height there. */
function shareBehind(place: number, height: number): number {
  if (place >= FAR) {
    let rest: number = place;
    for (let term: number = TERMS; term > 0; --term) rest = place + term / rest;
    return height / rest;
  }
  let sum: number = 0;
  let part: number = place;
  for (let odd: number = 3; sum + part !== sum; odd += 2) {
    sum += part;
    part *= (place * place) / odd;
  }
  return 0.5 - height * sum;
}
