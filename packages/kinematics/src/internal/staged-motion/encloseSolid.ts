import { BOUND_ROUNDING } from "./BOUND_ROUNDING";
import type { ILinkMaps } from "./ILinkMaps";
import type { ILinkRates } from "./ILinkRates";
import type { ISolidSize } from "./ISolidSize";
import type { MotionBox } from "./MotionBox";
import { longestImage } from "./longestImage";
import { matrixSize } from "./matrixSize";

/**
 * Greatest size of `u² (1 - u)² / 24` from 0 to 1: how far a curve leaves the cubic through
 * both of its ends and rates, for a fourth rate of 1 and a length of 1.
 */
const CUBIC: number = 1 / 384;

/** Greatest size of the rate of the same polynomial, which bounds the error of the rate. */
const CUBIC_RATE: number = Math.sqrt(3) / 216;

/** Greatest size of the second rate of the same polynomial. */
const CUBIC_CHANGE: number = 1 / 12;

/**
 * Widen a box so that a solid of a link stays in it over a section, with the greatest speed
 * and acceleration of its points and the turning speed of the link and its change.
 *
 * Every point of the solid moves on a curve whose cubic through both ends stays in the hull
 * of its four control points, which are maps of that point. The derivatives of the link's
 * frame bound how far the curve leaves the cubic, the line between both ends and the ends
 * themselves. All three bounds hold, so the least counts. A ball adds its radius to the way
 * of its centre, since it reaches as far in every direction however the link turns.
 *
 * @param rates Bounds of the derivatives of the link's frame over the section, or `null`
 *   when it has no length.
 * @reference Drake `a09e1934` (BSD-3-Clause), `common/trajectories/bezier_curve.cc`,
 *   `CalcDerivativePoints` 183-195: a polynomial and its derivatives lie in the hull of
 *   their control values. Only the method is taken.
 * @reference HPP, hpp-core `bc815168` (BSD-2-Clause),
 *   `src/continuous-validation/solid-solid-collision.cc`: the greatest speed of a point
 *   from the rates of the joints and the lengths behind them. Only the method is taken,
 *   with derivatives up to the fourth.
 */
export function encloseSolid(
  size: ISolidSize,
  maps: ILinkMaps,
  rates: ILinkRates | null,
  box: MotionBox,
): void {
  const { seconds, places, rates: speeds, spins, changes } = maps;
  const along = (
    lever: number,
  ): readonly [first: number, second: number, fourth: number] => {
    const [first, second, fourth] = [1, 2, 4].map((order) => (rates
      ? rates.place[order]! + lever * rates.turn[order]!
      : 0));
    return [first!, second!, fourth!];
  };
  const [first, second, fourth] = along(size.lever);
  const way = along(size.arm);
  const squared: number = seconds * seconds;
  let far: number = size.lever;
  for (let axis: number = 0; axis < 3; ++axis) {
    for (const sign of [-1, 1] as const) {
      const reached: readonly number[] = places.map((map) =>
        reach(size, map, axis, sign),
      );
      const ends: number = Math.max(reached[0]!, reached[reached.length - 1]!);
      const most: number = rates
        ? Math.min(
            Math.max(...reached) + CUBIC * squared * squared * way[2],
            ends + (squared / 8) * way[1],
            ends + (seconds / 2) * way[0],
          )
        : ends;
      const wide: number = most +
        BOUND_ROUNDING * (Math.abs(most) +
        seconds * first);
      if (sign > 0) box.most[axis] = Math.max(box.most[axis]!, wide);
      else box.least[axis] = Math.min(box.least[axis]!, -wide);
      far = Math.max(far, Math.abs(most));
    }
  }

  const lengths: readonly number[] = speeds.map((map, index) =>
    longestImage(size, map, spins[index]!),
  );
  const ends: number = Math.max(lengths[0]!, lengths[lengths.length - 1]!);
  // The rate of the cubic divides a difference of two places by the length of the section.
  const speed: number = rates
    ? Math.min(
        first,
        ends + (seconds / 2) * second,
        Math.max(...lengths) + CUBIC_RATE * squared * seconds * fourth + (BOUND_ROUNDING * far) / seconds,
      )
    : ends;
  const spin: number = Math.max(spins[0]!, spins[spins.length - 1]!);
  const turn: number = rates
    ? Math.min(rates.turn[1]!, spin + (seconds / 2) * rates.turn[2]!)
    : spin;
  box.speed = Math.max(box.speed, (1 + BOUND_ROUNDING) * speed);
  box.turn = Math.max(box.turn, (1 + BOUND_ROUNDING) * turn);
  if (!rates) return;
  // The second rate of the cubic divides the same difference by the square of the length.
  const bent: number = Math.max(
    ...changes.map((map) => longestImage(size, map, matrixSize(map))),
  );
  const acceleration: number = Math.min(
    second,
    bent + CUBIC_CHANGE * squared * fourth + (BOUND_ROUNDING * (far + seconds * first)) / squared,
  );
  box.acceleration =
    Math.max(box.acceleration, (1 + BOUND_ROUNDING) * acceleration);
  box.spin = Math.max(box.spin, (1 + BOUND_ROUNDING) * rates.spin);
}

/** How far a mapped solid reaches along an axis of the world, forward or back. A map of a control point is no rotation, and the ball is added to what it gives. */
function reach(
  { points, radius, disc }: ISolidSize,
  map: Float64Array,
  axis: number,
  sign: 1 | -1,
): number {
  const [x, y, z, shift] = [
    map[4 * axis]!,
    map[4 * axis + 1]!,
    map[4 * axis + 2]!,
    map[4 * axis + 3]!,
  ];
  let most: number = -Infinity;
  for (let at: number = 0; at < points.length; at += 3)
    most =
      Math.max(most, sign * (x * points[at]! + y * points[at + 1]! + z * points[at + 2]!));
  if (!disc) return sign * shift + most + radius;
  const squared: number = x * x + y * y + z * z;
  const along: number = x * disc.axis.x + y * disc.axis.y + z * disc.axis.z;
  return sign * shift +
    most +
    radius +
    disc.radius * Math.sqrt(Math.max(0, squared - along * along));
}
