import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Place on the picture of a cut's core: around the head in turns, and down from the crown
 * in metres.
 *
 * Over the crown the way down is the angle from it. Before and behind the shoulders the
 * turn flattens into the way aside, for hair lies there on edge to the axis of the head.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the chart of its hair volume
 *
 * @param x Place ahead of the middle of the head, metres.
 * @param y Place above it.
 * @param z Place to its right.
 */
export function chartHumanHairCore(
  x: number,
  y: number,
  z: number,
): readonly [number, number] {
  const front: number = share((-0.035 - y) * 13) * share(x * 24);
  const flat: number = 0.5 +
    AutoMovieGeometryMath.atan2(z, x) / (2 *
    Math.PI) * (1 -
    front) +
    Math.max(-0.45, Math.min(0.45, 0.95 * z)) * front;
  const back: number = share((-0.085 - y) * 10) * share(-x * 10);
  return [
    flat + ((z >= 0 ? 1 : 0) - 1.27 * z - flat) * back,
    y > 0
      ? 0.11 * AutoMovieGeometryMath.atan2(Math.sqrt(x * x + z * z), y)
      : Math.PI * 0.055 - y,
  ];
}

function share(value: number): number {
  return Math.min(1, Math.max(0, value));
}
