import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";

/**
 * How far the foremost skin of the left half of a chest stands beside the median, in the unit of the section.
 *
 * The skin runs nearly level there, so the place is that of the top of a parabola through the foremost direction and both beside it.
 *
 * @param atRadius When the skin is available, refine the peak between the samples. A flatter crest can move over a tenth of a millimetre there.
 * @param radii From the middle of the section to the skin at `0..359` degrees.
 */
export function pointHumanBust(
  radii: ArrayLike<number>,
  atRadius?: (degrees: number) => number,
): number {
  const ahead = (degree: number): number => radii[degree]! *
    HUMAN_TAPE_DIRECTIONS[degree]!.sin;
  const aside = (degree: number): number => radii[degree]! *
    HUMAN_TAPE_DIRECTIONS[degree]!.cos;
  let top: number = 1;
  for (let degree: number = 2; degree < 90; ++degree)
    if (
    ahead(degree) >
    ahead(top)
  )
    top = degree;
  const [before, at, after]: number[] = [top - 1, top, top + 1].map(ahead);
  const bend: number = before! - 2 * at! + after!;
  const off: number = bend < 0
    ? Math.max(-1, Math.min(1, (before! - after!) / (2 * bend)))
    : 0;
  if (atRadius) {
    const turn: number = top + off;
    const front = (one: number): number => atRadius(one) *
      AutoMovieGeometryMath.sin(one * Math.PI / 180);
    const [left, peak, right]: [number, number, number] = [
      front(turn - STEP),
      front(turn),
      front(turn + STEP),
    ];
    const second: number = left - 2 * peak + right;
    const angle: number = second < 0
      ? turn + STEP * Math.max(-1, Math.min(1, (left - right) / (2 * second)))
      : turn;
    return atRadius(angle) * AutoMovieGeometryMath.cos(angle * Math.PI / 180);
  }
  return aside(top) +
    off * (aside(top + 1) -
    aside(top - 1)) / 2 +
    off * off * (aside(top + 1) - 2 * aside(top) +
    aside(top - 1)) / 2;
}

/** A tenth of the one degree between samples. */
const STEP: number = 0.1;
