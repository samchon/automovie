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
  // A peak between two rays can stand ahead of another whose sampled
  // ray was higher. Compare every local summit and both endpoints.
  let highest = ahead(90);
  let width = 0;
  if (ahead(0) > highest) {
    highest = ahead(0);
    width = aside(0);
  }
  for (let top = 1; top < 90; ++top) {
    const before = ahead(top - 1);
    const at = ahead(top);
    const after = ahead(top + 1);
    // The nearest sampled ray can also be an endpoint. Keep its
    // one-sided parabola only if the vertex lies on the skin.
    if ((at < before && top !== 1) || (at < after && top !== 89)) continue;
    if (at > highest) {
      highest = at;
      width = aside(top);
    }
    const bend = before - 2 * at + after;
    if (bend >= 0) continue;
    const off = (before - after) / (2 * bend);
    if (Math.abs(off) > 1) continue;
    if (atRadius) {
      const turn = top + off;
      const step = Math.min(STEP, turn, 90 - turn);
      if (step <= 0) continue;
      const front = (one: number): number => atRadius(one) *
        AutoMovieGeometryMath.sin(one * Math.PI / 180);
      const left = front(turn - step);
      const peak = front(turn);
      const right = front(turn + step);
      const second = left - 2 * peak + right;
      const angle = second < 0
        ? turn + step * Math.max(-1, Math.min(1, (left - right) / (2 * second)))
        : turn;
      const radius = atRadius(angle);
      const depth = radius * AutoMovieGeometryMath.sin(angle * Math.PI / 180);
      if (depth > highest) {
        highest = depth;
        width = radius * AutoMovieGeometryMath.cos(angle * Math.PI / 180);
      }
    } else {
      const depth = at + off * (after - before + off * bend) / 2;
      if (depth > highest) {
        highest = depth;
        width = aside(top) + off * (aside(top + 1) - aside(top - 1)) / 2 +
          off * off * (aside(top + 1) - 2 * aside(top) + aside(top - 1)) / 2;
      }
    }
  }
  return width;
}

/** A tenth of the one degree between samples. */
const STEP: number = 0.1;
