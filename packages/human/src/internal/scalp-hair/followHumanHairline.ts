import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanScalpPoint,
} from "@automovie/interface";

/**
 * Follow a hairline given as places round the head.
 *
 * The curve is a closed cubic Hermite one of the elevation over the bearing, with central
 * derivatives for uneven spacing. Places without one on the wearer's left are mirrored.
 *
 * @param places Places of the line, at least one, no two at the same bearing.
 * @param centre Middle of the head at the height of the eyes, metres.
 * @param raised Height by which the middle of the forehead's line has moved up, metres. It
 *   fades toward the ears.
 * @returns Way of a point of the head over the line along its meridian, metres, negative
 *   under it.
 */
export function followHumanHairline(
  places: readonly IAutoMovieHumanScalpPoint[],
  centre: AutoMovieVector3Tuple,
  raised: number = 0,
): (point: AutoMovieVector3Tuple) => number {
  const both: readonly IAutoMovieHumanScalpPoint[] = places.some((
    { bearing },
  ): boolean => bearing < 0)
    ? places
    : [...places, ...places.filter(({ bearing }): boolean => bearing > 0 && bearing < 180)
        .map(({ bearing, elevation }): IAutoMovieHumanScalpPoint => ({ bearing: -bearing, elevation }))];
  const knots: readonly (readonly [bearing: number, elevation: number])[] = both.map(
    ({ bearing, elevation }): readonly [number, number] => [
      ((bearing + 360) % 360) * Math.PI / 180,
      elevation * Math.PI / 180,
    ],
  ).sort(([a], [b]): number => a - b);
  const count: number = knots.length;

  /** A knot by its place in the endless row that the closed curve unrolls to. */
  function knot(i: number): readonly [number, number] {
    const turn: number = Math.floor(i / count);
    const [bearing, elevation]: readonly [number, number] = knots[i -
      turn * count]!;
    return [bearing + 2 * Math.PI * turn, elevation];
  }

  function gradient(i: number): number {
    const [from, low]: readonly [number, number] = knot(i - 1);
    const [at, middle]: readonly [number, number] = knot(i);
    const [to, high]: readonly [number, number] = knot(i + 1);
    return ((to -
      at) * (middle -
      low) / (at -
      from) +
      (at -
      from) * (high -
      middle) / (to -
      at)) /
      (to - from);
  }

  function read(bearing: number): number {
    let i: number = -1;
    while (i < count - 1 && knot(i + 1)[0] <= bearing) ++i;
    const [from, low]: readonly [number, number] = knot(i);
    const [to, high]: readonly [number, number] = knot(i + 1);
    const step: number = to - from;
    const t: number = (bearing - from) / step;
    return (1 + 2 * t) * (1 - t) * (1 - t) * low +
      t * (1 - t) * (1 - t) * step * gradient(i) +
      U.smoothstep(t) * high -
      t * t * (1 - t) * step * gradient(i + 1);
  }

  return (point: AutoMovieVector3Tuple): number => {
    const x: number = point[0] - centre[0];
    const y: number = point[1] - centre[1];
    const z: number = point[2] - centre[2];
    const level: number = Math.sqrt(x * x + z * z);
    const bearing: number = AutoMovieGeometryMath.atan2(z, x);
    return Math.sqrt(x * x + y * y + z * z) * (AutoMovieGeometryMath.atan2(y, level) -
      read(bearing < 0 ? bearing + 2 * Math.PI : bearing)) -
      raised * (level === 0 ? 1 : Math.max(0, x / level));
  };
}
