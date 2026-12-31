import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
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
  const bearings: Float64Array = new Float64Array(count);
  const elevations: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    bearings[i] = knots[i]![0];
    elevations[i] = knots[i]![1];
  }

  /** Precomputed central derivative at each knot on the periodic bearing circle. */
  const gradients: Float64Array = new Float64Array(count);
  const twoPi: number = 2 * Math.PI;
  for (let i: number = 0; i < count; ++i) {
    const prev: number = i === 0 ? count - 1 : i - 1;
    const next: number = i === count - 1 ? 0 : i + 1;
    const from: number = bearings[prev]! - (i === 0 ? twoPi : 0);
    const at: number = bearings[i]!;
    const to: number = bearings[next]! + (i === count - 1 ? twoPi : 0);
    const low: number = elevations[prev]!;
    const middle: number = elevations[i]!;
    const high: number = elevations[next]!;
    gradients[i] = ((to - at) * (middle - low) / (at - from) + (at - from) * (high - middle) / (to - at)) / (to - from);
  }

  function read(bearing: number): number {
    let i: number = -1;
    if (bearing >= bearings[0]!) {
      let lo: number = 0;
      let hi: number = count - 1;
      while (lo < hi) {
        const mid: number = (lo + hi + 1) >>> 1;
        if (bearings[mid]! <= bearing) lo = mid;
        else hi = mid - 1;
      }
      i = lo;
    }
    const i0: number = i < 0 ? count - 1 : i;
    const i1: number = i + 1 === count ? 0 : i + 1;
    const from: number = bearings[i0]! - (i < 0 ? twoPi : 0);
    const to: number = bearings[i1]! + (i + 1 === count ? twoPi : 0);
    const low: number = elevations[i0]!;
    const high: number = elevations[i1]!;
    const step: number = to - from;
    const t: number = (bearing - from) / step;
    return (1 + 2 * t) * (1 - t) * (1 - t) * low +
      t * (1 - t) * (1 - t) * step * gradients[i0]! +
      AutoMovieGeometryUnitStepOperations.smoothstep(t) * high -
      t * t * (1 - t) * step * gradients[i1]!;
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
