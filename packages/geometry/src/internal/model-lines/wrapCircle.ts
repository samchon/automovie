import type { IAutoMovieVector2 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICircleWrap } from "./ICircleWrap";

/**
 * Lay a taut line from one point to another over a circle about the origin.
 *
 * The line passes on the side that `side` points to, and without one on the shorter
 * way. Where it runs clear on that side already, or an end lies within the circle, it
 * touches nothing and the answer is `null`.
 *
 * Copyright 2021 DeepMind Technologies Limited. Licensed under the Apache License,
 * Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ported from `wrap_circle`,
 * `length_circle` and `is_intersect` of `src/engine/engine_util_misc.c` of
 * `google-deepmind/mujoco@da8449a12f4c`, and changed: a side is a direction, the least
 * sizes are zero instead of a fixed number, and the turn is given in place of the length.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the wrap of a line
 * round a circle
 */
export function wrapCircle(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  radius: number,
  side: IAutoMovieVector2 | null,
): ICircleWrap | null {
  const [aa, bb, rr] = [
    a.x * a.x + a.y * a.y,
    b.x * b.x + b.y * b.y,
    radius * radius,
  ];
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const dd: number = dx * dx + dy * dy;
  if (radius <= 0 || aa < rr || bb < rr || dd === 0) return null;
  // The place of the chord that is nearest to the centre.
  const share: number = Math.max(0, Math.min(1, -(dx * a.x + dy * a.y) / dd));
  const x: number = a.x + share * dx;
  const y: number = a.y + share * dy;
  const clear: boolean = x * x + y * y >= rr;
  // The line takes the way of the two chords over the side. The straight chord goes the
  // same way if both sweep the same angle, for two ways differ by whole turns.
  const around: number | null = side && winding(a, side) + winding(side, b);
  if (clear && (around === null ||
    Math.abs(around - winding(a, b)) < Math.PI)) {
    // A single point of contact still divides the two free stretches that take slack.
    if (share > 0 && share < 1 && x * x + y * y === rr) {
      const point = { x, y };
      return { from: point, to: point, turn: 0 };
    }
    return null;
  }
  const [s, t] = [Math.sqrt(aa - rr), Math.sqrt(bb - rr)];
  const ways = ([1, -1] as const).map((sign) => {
    const from: IAutoMovieVector2 = {
      x: (a.x * rr - sign * radius * a.y * s) / aa,
      y: (a.y * rr + sign * radius * a.x * s) / aa,
    };
    const to: IAutoMovieVector2 = {
      x: (b.x * rr + sign * radius * b.y * t) / bb,
      y: (b.y * rr - sign * radius * b.x * t) / bb,
    };
    const angle: number = Math.abs(winding(from, to));
    // A turn whose rise off the chord is lost in rounding has no side.
    const back: boolean = angle > Math.sqrt(weldDistance(1)) &&
      sign * (from.x * to.y - from.y * to.x) < 0;
    return {
      from,
      to,
      turn: sign * (back ? 2 * Math.PI - angle : angle),
      crossed: crosses(a, from, b, to),
      chord: (from.x - to.x) * (from.x - to.x) + (from.y - to.y) * (from.y - to.y),
    };
  });
  const [ahead, astern] = [ways[0]!, ways[1]!];
  const way = around !== null
    ? around > 0
      ? ahead
      : astern
    : astern.crossed || (!ahead.crossed && ahead.chord < astern.chord)
      ? ahead
      : astern;
  return way.crossed ? null : { from: way.from, to: way.to, turn: way.turn };
}

/** The angle from one direction to another, in (-π, π]. */
function winding(p: IAutoMovieVector2, q: IAutoMovieVector2): number {
  return atan2Binary64(p.x * q.y - p.y * q.x, p.x * q.x + p.y * q.y);
}

/** Whether the segment `a` to `b` crosses the one from `c` to `d`. */
function crosses(
  a: IAutoMovieVector2, b: IAutoMovieVector2, c: IAutoMovieVector2, d: IAutoMovieVector2,
): boolean {
  const [ux, uy, vx, vy] = [b.x - a.x, b.y - a.y, d.x - c.x, d.y - c.y];
  const determinant: number = vy * ux - vx * uy;
  if (determinant === 0) return false;
  const [wx, wy] = [a.x - c.x, a.y - c.y];
  const on: number = (vx * wy - vy * wx) / determinant;
  const other: number = (ux * wy - uy * wx) / determinant;
  return on >= 0 && on < 1 && other >= 0 && other < 1;
}
