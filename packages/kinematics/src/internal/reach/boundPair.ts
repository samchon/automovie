import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ReachStep } from "./ReachStep";

/**
 * Bound the distance of two points that are rigid on both sides of one centre of turning.
 *
 * For lengths `p` and `q` that enclose the angle `t` it is
 * `sqrt((p - q)^2 + 4 p q sin^2(t / 2))`, the law of cosines without its cancellation. One
 * hinge gives all of `t` and is exact. Any other turn changes the angle at rest by at most
 * the sum of what each part of it can do. The part next to the second point turns it about
 * an axis that is rigid with it, by `2 asin(sin(beta) sin(T / 2))` at the angle `beta` to
 * that axis, and all others count whole.
 *
 * @param a From the centre to the first point, metres, at rest.
 * @param b From the centre to the second one.
 * @param turns The turns about this centre, from the first point to the second one.
 *
 * @reference [R. M. Murray, Z. Li and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2](https://www.cds.caltech.edu/~murray/mlswiki/): rigid-body axis-angle rotation (Rodrigues formula) and cancellation-free half-angle law of cosines.
 */
export function boundPair(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  turns: readonly Exclude<ReachStep, { readonly type: "slide" }>[],
): IPairBound {
  const { addScaled, angleBetween, cross, dot, length } = AutoMovieGeometryVector3;
  const sine = (angle: number): number => AutoMovieGeometryMath.sin(angle / 2) **
    2;
  const [only] = turns;
  if (turns.length === 1 && only?.type === "hinge") {
    const { axis } = only;
    const [heightA, heightB] = [dot(a, axis), dot(b, axis)];
    const [x, y] = [addScaled(a, axis, -heightA), addScaled(b, axis, -heightB)];
    const [p, q] = [length(x), length(y)];
    const rest: number = AutoMovieGeometryMath.atan2(
      dot(axis, cross(x, y)),
      dot(x, y),
    );
    const [from, to] = [
      rest + only.least - WIDENING,
      rest + only.most + WIDENING,
    ];
    const holds = (angle: number): boolean => to - from >= 2 * Math.PI ||
      angle + 2 * Math.PI * Math.ceil((from - angle) / (2 * Math.PI)) <= to;
    const at = (share: number): number => Math.sqrt(
      (heightA - heightB) ** 2 + (p - q) ** 2 + 4 * p * q * share,
    );
    return {
      least: at(holds(0) ? 0 : Math.min(sine(from), sine(to))),
      most: at(holds(Math.PI) ? 1 : Math.max(sine(from), sine(to))),
    };
  }

  const [p, q] = [length(a), length(b)];
  const change: number = turns.reduce((
    sum: number,
    turn,
    index: number,
  ): number => {
    const most: number = Math.min(Math.PI, turn.type === "swing" ? turn.most : Math.max(-turn.least, turn.most));
    if (turn.type === "swing" || index < turns.length - 1) return sum + most;
    const slant: number = AutoMovieGeometryMath.sin(angleBetween(b, turn.axis)) * AutoMovieGeometryMath.sin(most / 2);
    return sum + 2 * AutoMovieGeometryMath.atan2(slant, Math.sqrt(Math.max(0, 1 - slant * slant)));
  }, WIDENING);
  const rest: number = angleBetween(a, b);
  const at = (angle: number): number => Math.sqrt(
    (p - q) ** 2 + 4 * p * q * sine(angle),
  );
  return {
    least: at(Math.max(0, rest - change)),
    most: at(Math.min(Math.PI, rest + change)),
  };
}

/** Radians by which a range is widened, so that rounding excludes no pose at its end. */
const WIDENING: number = 1e-12;

/** Least and greatest distance. */
interface IPairBound {
  readonly least: number;
  readonly most: number;
}
