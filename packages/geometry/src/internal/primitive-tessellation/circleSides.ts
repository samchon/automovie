import { acosBinary64 } from "../binary64/binary64Operations";

/**
 * Fewest equal sides, at least three, whose middles lie at most `deviation`
 * under a circle of the given radius, both in the same unit.
 *
 * A side that turns by `2 acos(1 - deviation / radius)` lies that far under it.
 *
 * @reference [Clipper2](https://github.com/AngusJohnson/Clipper2): the steps of a round
 */
export function circleSides(radius: number, deviation: number): number {
  if (
    !Number.isFinite(radius) ||
    radius <= 0 ||
    !Number.isFinite(deviation) ||
    deviation <= 0
  )
    throw new RangeError("Circle sides require finite positive dimensions");
  if (deviation >= radius) return 3;
  const angle: number = acosBinary64(1 - deviation / radius);
  if (!(angle > 0))
    throw new RangeError("Circle sides exceed representable segment count");
  const count: number = Math.max(3, Math.ceil(Math.PI / angle));
  if (!Number.isSafeInteger(count) || count >= 0xffffffff)
    throw new RangeError("Circle sides exceed representable segment count");
  return count;
}
