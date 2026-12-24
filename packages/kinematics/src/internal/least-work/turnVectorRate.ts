import { AutoMovieGeometryMath } from "@automovie/geometry";

import { multiplyVariation } from "./multiplyVariation";
import { turnVariation } from "./turnVariation";

/**
 * Bound the second or the fourth rate of the rotation vector of a turn, radians, from the
 * bounds of its axes.
 *
 * Each rate of the axes is that rate of the turning speed plus products of the lower ones,
 * so the speeds follow one after the other. Half of them bound the rates of the
 * quaternion. The vector is twice its first three numbers times `a / sin a`, with `a` half
 * of the turn. That factor is a smooth function of the fourth number up to a whole turn,
 * and the chain rule joins both. All its derivatives grow with the turn, so one at a
 * greater turn bounds them, and it is read at no less than a sixth of a turn, where nothing
 * cancels.
 *
 * @param axes Bounds of the first to fourth rate of the axes.
 * @param most Greatest turn, radians. A whole turn has no bound.
 * @param order Which rate.
 */
export function turnVectorRate(
  axes: Float64Array,
  most: number,
  order: 2 | 4,
): number {
  const half: number = Math.max(most / 2, Math.PI / 6);
  if (half >= Math.PI) return Infinity;
  const speeds: Float64Array = new Float64Array(5);
  for (let rate: number = 1; rate <= 4; ++rate)
    speeds[rate] =
      axes[rate -
      1]! + (rate < 3 ? 0 : turnVariation(speeds)[rate]!);
  const numbers: Float64Array = turnVariation(
    speeds.map((speed: number): number => speed / 2),
  );

  const c: number = AutoMovieGeometryMath.cos(half);
  const s: number = AutoMovieGeometryMath.sin(half);
  // (1 - c c) f' = c f - 1, and each further derivative of it gives the next number.
  const f: number[] = [half / s];
  f.push((c * f[0]! - 1) / (s * s));
  for (let k: number = 1; k < 4; ++k)
    f.push((k * k * f[k - 1]! + (2 * k + 1) * c * f[k]!) / (s * s));
  const size = (k: number): number => Math.abs(f[k]!);
  const [a, b, d, e]: readonly [number, number, number, number] = [
    numbers[1]!,
    numbers[2]!,
    numbers[3]!,
    numbers[4]!,
  ];
  const factor: Float64Array = Float64Array.of(
    size(0),
    size(1) * a,
    size(2) * a * a + size(1) * b,
    size(3) * a * a * a + 3 * size(2) * a * b + size(1) * d,
    size(4) * a * a * a * a + 6 * size(3) * a * a * b + size(2) * (4 * a * d + 3 * b * b) + size(1) * e,
  );
  return 2 * multiplyVariation(factor, numbers)[order]!;
}
