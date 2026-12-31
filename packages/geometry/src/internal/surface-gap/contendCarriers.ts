import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import { doubtOfCarriers } from "./doubtOfCarriers";
import { farthestOnCarrier } from "./farthestOnCarrier";
import { spansBelow } from "./spansBelow";
import { squareOfCarrier } from "./squareOfCarrier";

/**
 * Find between which shares one feature can be as near as another to some place that lies beside the way by at most `h`.
 *
 * The straight way itself is over the other feature, so its vector `v` ends on it. From a place `b` beside the
 * way the square of the distance to that end is `|v|² + 2 v·b + |b|²`. The one with the vector `u` is at least as far
 * as its plane or line, whose square is `|u|² + 2 u·b` or more. With `d = u - v` the one can thus win only where
 * its square is above that of the other by at most `2 h |d| + h²`. Another `h²` is room.
 *
 * For each positive `k`, `2 h |d|` is at most `k d² + h² / k`, which leaves a quadratic. With `k = 1 / 2` an edge
 * beside a face counts only within three times `h`. With `h` over the greatest `|d|` a feature that comes nearer from
 * afar counts only just before it can win. What fails either does not count.
 *
 * @param beside That length `h` in units of the way.
 * @returns Intervals in the order of the way. There are two where the one is as near before and behind a part
 *   on which it is farther, as two halves of a floor beside a ridge.
 */
export function contendCarriers(
  one: ISurfaceCarrier,
  other: ISurfaceCarrier,
  from: number,
  to: number,
  beside: number,
): readonly (readonly [number, number])[] {
  const [first, last] = beside === 0 ? [one.from, one.to] : one.wide;
  const [low, high] = [Math.max(from, first), Math.min(to, last)];
  if (low > high) return [];
  const [a, b] = [squareOfCarrier(one), squareOfCarrier(other)];
  const near: number = doubtOfCarriers(one, other) + 2 * beside * beside;
  const [square, half, constant] = [a[0] - b[0], a[1] - b[1], a[2] - b[2] - near];
  if (beside === 0) return spansBelow(square, half, constant, low, high);
  const apart = { start: subtract(one.start, other.start), along: subtract(one.along, other.along) };
  const d = squareOfCarrier(apart);
  let spans: readonly (readonly [number, number])[] = spansBelow(
    square - d[0] / 2, half - d[1] / 2, constant - d[2] / 2 - 2 * beside * beside, low, high,
  );
  // The second time the greatest `|d|` is that of the shares which are left.
  for (let pass: number = 0; pass < 2; ++pass)
    spans = spans.flatMap(([begin, end]) =>
      spansBelow(square, half, constant - 2 * beside * farthestOnCarrier(apart, begin, end), begin, end));
  return spans;
}
