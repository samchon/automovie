import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRootMap } from "./IRootMap";
import { mapDirection } from "./mapDirection";

/** Map the coefficients of a curve of places or attitudes. Its times stay. */
export function mapRootCurve(
  curve: IAutoMovieStagedCurve,
  { hand, left, right, from, origin }: IRootMap,
): IAutoMovieStagedCurve {
  const { width, times } = curve;
  const { multiply } = AutoMovieGeometryQuaternion;
  const coefficients: Float64Array = new Float64Array(
    curve.coefficients.length,
  );
  for (let piece: number = 0; piece < times.length - 1; ++piece)
    for (let power: number = 0; power < 4; ++power) {
      const at = (part: number): number => 4 * (width * piece + part) + power;
      const [x, y, z, w] = [0, 1, 2, 3].map(
        (part: number): number => (part < width
          ? curve.coefficients[at(part)]!
          : 0),
      ) as [number, number, number, number];
      const mapped: IAutoMovieQuaternion = width === 4
        ? multiply(multiply(left, { x, y, z, w }), right)
        : { ...mapPlace({ x, y, z }, power), w: 0 };
      coefficients[at(0)] = mapped.x;
      coefficients[at(1)] = mapped.y;
      coefficients[at(2)] = mapped.z;
      if (width === 4) coefficients[at(3)] = mapped.w;
    }
  return {
    kind: curve.kind, width, times, coefficients,
    ...(curve.terminal && { terminal: mapEnd(curve.terminal, 0) }),
    ...(curve.repeats && { repeats: {
      count: curve.repeats.count,
      rise: mapEnd(curve.repeats.rise, 1),
    } }),
  };

  /** A held end is a position. The gain of a pass is a difference. */
  function mapEnd(values: Float64Array, power: 0 | 1): Float64Array {
    const xyz = { x: values[0]!, y: values[1]!, z: values[2]! };
    if (width === 4) {
      const q = multiply(multiply(left, { ...xyz, w: values[3]! }), right);
      return Float64Array.of(q.x, q.y, q.z, q.w);
    }
    const point = mapPlace(xyz, power);
    return Float64Array.of(point.x, point.y, point.z);
  }

  /** Only the first power of a cubic, which has no time in it, is moved. */
  function mapPlace(
    place: IAutoMovieVector3,
    power: number,
  ): IAutoMovieVector3 {
    const { add, subtract } = AutoMovieGeometryVector3;
    return power > 0
      ? mapDirection(hand, left, place)
      : add(origin, mapDirection(hand, left, subtract(place, from)));
  }
}
