import { acosBinary64 } from "../binary64/binary64Operations";

/**
 * Fewest equal sides, at least three, whose middles lie at most `deviation`
 * under a circle of the given radius, both in the same unit.
 *
 * A side that turns by `2 acos(1 - deviation / radius)` lies that far under it:
 * `steps_per_360` in `ClipperOffset::DoGroupOffset` of Clipper2 `4be4655`
 * (`CPP/Clipper2Lib/src/clipper.offset.cpp`).
 *
 * @reference [Clipper2](https://github.com/AngusJohnson/Clipper2): the steps of a round
 */
export function circleSides(radius: number, deviation: number): number {
  return deviation >= radius
    ? 3
    : Math.max(3, Math.ceil(Math.PI / acosBinary64(1 - deviation / radius)));
}
