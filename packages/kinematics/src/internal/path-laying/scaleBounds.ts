import type { Bounds } from "../path-playing/Bounds";

/** Greatest sizes of a quantity times a constant that is not negative. */
export function scaleBounds(
  [size, first, second, third, fourth]: Bounds,
  factor: number,
): Bounds {
  return [factor * size, factor * first, factor * second, factor * third, factor * fourth];
}
