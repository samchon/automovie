import { AutoMovieGeometryMath } from "@automovie/geometry";

import { MOST_PIECES } from "./MOST_PIECES";

/**
 * Write a cubic of the unit interval whose third coefficient would vanish in seconds.
 *
 * On two steps of length d, replace u³ by d u² on the first and by
 * d³ + 2 d² v + 5 d v² on the second, where v starts at the middle.
 * The pair meets both end values and rates and has one rate at the middle.
 * The miss on either half is at most 4 d³ / 27. Lower powers are exact.
 *
 * @returns An absolute bound including the conversion to seconds, or infinity
 *   if even the quadratic terms or the clock knots cannot be represented.
 */
export function fitLongCubic(
  unit: Float64Array,
  origin: number,
  duration: number,
  allowance: number,
  times: number[],
  coefficients: number[],
): number {
  const width = unit.length / 4;
  const size = (read: (offset: number) => number): number =>
    AutoMovieGeometryMath.norm(Array.from({ length: width }, (_, i) => read(4 * i)));
  const third = size((i) => unit[i + 3]!);
  let count = 2;
  let miss = third / 54;
  while (miss > allowance / 2 && count <= MOST_PIECES) {
    count *= 2;
    miss /= 8;
  }
  if (count + times.length > MOST_PIECES) return Infinity;
  const step = 1 / count;
  const magnitude = size((i) => Math.abs(unit[i]!) + Math.abs(unit[i + 1]!) +
    Math.abs(unit[i + 2]!) + Math.abs(unit[i + 3]!));
  const speed = size((i) => Math.abs(unit[i + 1]!) + 2 * Math.abs(unit[i + 2]!) +
    3 * Math.abs(unit[i + 3]!));
  let rounding = 0;
  for (let k = 0; k < count; ++k) {
    const u = k * step;
    const first = origin + duration * u;
    const next = origin + duration * ((k + 1) * step);
    if (first >= next) return Infinity;
    const offset = Math.abs((first - origin) / duration - u);
    const length = (next - first) / duration;
    if (offset > step / 2 || length > 2 * step) return Infinity;
    times.push(first);
    const odd = k % 2 === 1;
    let lost = 0;
    for (let i = 0; i < unit.length; i += 4) {
      const a = unit[i]!;
      const b = unit[i + 1]!;
      const c = unit[i + 2]!;
      const d = unit[i + 3]!;
      const value = a + u * (b + u * (c + u * d));
      const rate = b + u * (2 * c + u * 3 * d) - (odd ? d * step * step : 0);
      const bend = c + 3 * d * u + (odd ? 2 : 1) * d * step;
      const linear = rate / duration;
      const quadratic = bend / duration / duration;
      lost += length * (Math.abs(rate - linear * duration) +
        length * Math.abs(bend - quadratic * duration * duration));
      coefficients.push(value, linear, quadratic, 0);
    }
    // A rounded knot can also extend this quadratic beyond its intended half.
    const drift = offset + Math.abs(length - step);
    rounding = Math.max(rounding, lost + 4 * drift * speed);
  }
  return miss + rounding + 32 * Number.EPSILON * magnitude;
}
