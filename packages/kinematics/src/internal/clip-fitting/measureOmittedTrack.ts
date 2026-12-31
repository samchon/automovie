import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieTrack } from "@automovie/interface";

/**
 * Greatest missing change from rest, or from the first value for scalar channels.
 * For a rotation the normalized chord traverses the same arc as shortest-path
 * slerp. For cubic keys evaluate the Hermite polynomial with time-scaled slopes.
 *
 * @reference [glTF 2.0, Appendix C](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#interpolation)
 */
export function measureOmittedTrack(
  { times, values, interpolation }: IAutoMovieTrack,
  used: ReadonlySet<number>,
  rest?: readonly number[],
): number {
  const cubic: boolean = interpolation === "cubicspline";
  const stride: number = values.length / times.length;
  const width: number = cubic ? stride / 3 : stride;
  const first: number = cubic ? width : 0;
  if (used.size === width) return 0;
  const rotation: boolean = rest?.length === 4;
  let most: number = 0;
  // Independently mapped numbers lose only their own unrepresented components.
  if (!rest) {
    for (let i: number = 0; i < width; ++i) {
      if (used.has(i)) continue;
      const base: number = values[first + i]!;
      let previous: number = 0;
      for (let k: number = 1; k < times.length; ++k) {
        const at: number = first + k * stride + i;
        const value: number = values[at]! - base;
        most = Math.max(most, Math.abs(value));
        if (cubic) {
          const span: number = times[k]! - times[k - 1]!;
          const c0: number = previous;
          const c1: number = span * values[at - stride + width]!;
          const incoming: number = span * values[at - width]!;
          const c2: number = 3 * (value - previous) - 2 * c1 - incoming;
          const c3: number = 2 * (previous - value) + c1 + incoming;
          // Derivative is 3*c3*t^2 + 2*c2*t + c1 = 0; solve directly in closed form.
          const qa: number = 3 * c3;
          const qb: number = 2 * c2;
          if (Math.abs(qa) <= 1e-15 * (Math.abs(qb) + Math.abs(c1))) {
            if (qb !== 0) {
              const t: number = -c1 / qb;
              if (t > 0 && t < 1) {
                const v: number = Math.abs(c0 + t * (c1 + t * (c2 + t * c3)));
                if (v > most) most = v;
              }
            }
          } else {
            const disc: number = qb * qb - 4 * qa * c1;
            if (disc >= 0) {
              const root: number = Math.sqrt(disc);
              const inv: number = 0.5 / qa;
              const t0: number = (-qb - root) * inv;
              const t1: number = (-qb + root) * inv;
              if (t0 > 0 && t0 < 1) {
                const v: number = Math.abs(c0 + t0 * (c1 + t0 * (c2 + t0 * c3)));
                if (v > most) most = v;
              }
              if (t1 > 0 && t1 < 1) {
                const v: number = Math.abs(c0 + t1 * (c1 + t1 * (c2 + t1 * c3)));
                if (v > most) most = v;
              }
            }
          }
        }
        previous = value;
      }
    }
    return most;
  }
  const fixed = rotation
    ? AutoMovieGeometryQuaternion.normalize({ x: rest[0]!, y: rest[1]!, z: rest[2]!, w: rest[3]! })
    : null;
  const basis = fixed && [fixed.x, fixed.y, fixed.z, fixed.w];
  function measure(row: readonly number[]): number {
    if (!fixed) return AutoMovieGeometryMath.hypot(row[0]!, row[1]!, row[2]!);
    const [x, y, z, w] = row;
    return AutoMovieGeometryMath.degrees(
      AutoMovieGeometryQuaternion.angle(AutoMovieGeometryQuaternion.normalize({ x: x!, y: y!, z: z!, w: w! }), fixed),
    );
  }

  const mapped = used.size ? rest.map((_, i) => used.has(i)) : undefined;
  let previous: number[] = [];
  for (let k: number = 0; k < times.length; ++k) {
    const at: number = first + k * stride;
    const row: number[] = rest.map((base, i) => {
      const value: number = mapped?.[i] ? base : values[at + i]!;
      return rotation ? value : value - base;
    });
    most = Math.max(most, measure(row));
    if (k && (cubic || (rotation && interpolation === "linear"))) {
      const flip: boolean = !cubic && dot(previous, row) < 0;
      let span: number | undefined;
      const curves = row.map((value, i) => {
        if (mapped?.[i]) return [value];
        const a: number = previous[i]!;
        if (!cubic) return [a, (flip ? -value : value) - a];
        const left = values[at + i - stride + width]!;
        const right = values[at + i - width]!;
        if (a === value && left === 0 && right === 0) return [value];
        const duration = left === 0 && right === 0 ? 1 : (span ??= times[k]! - times[k - 1]!);
        const out: number = duration * left;
        const incoming: number = duration * right;
        return [
          a,
          out,
          3 * (value - a) - 2 * out - incoming,
          2 * (a - value) + out + incoming,
        ];
      });
      // With zero tangents each vector follows the chord at 3t^2 - 2t^3.
      // Its norm is convex on that chord. Normalized rotations may still
      // reach a half-turn inside the interval, so retain their root search.
      if (cubic && span === undefined && (!rotation || curves.every((curve) => curve.length === 1))) {
        previous = row;
        continue;
      }
      const square: number[] = [];
      for (const curve of curves) accumulate(square, curve, curve, 1);
      let candidates: number[];
      if (basis) {
        // The absolute cosine of half the angle is |q.rest| / sqrt(q.q).
        // Its minima occur at zeros of the numerator or stationary points.
        const along: number[] = [];
        for (const [i, curve] of curves.entries())
          accumulate(along, curve, [basis[i]!], 1);
        const stationary: number[] = [];
        accumulate(stationary, derivative(along), square, 2);
        accumulate(stationary, along, derivative(square), -1);
        candidates =
          [...AutoMovieGeometryMath.polynomialUnitRoots(along), ...AutoMovieGeometryMath.polynomialUnitRoots(stationary)];
      } else candidates = AutoMovieGeometryMath.polynomialUnitRoots(derivative(square));
      for (const t of candidates) {
        if (t <= 0 || t >= 1) continue;
        const point = curves.map((curve) => evaluate(curve, t));
        if (rotation && point.every((value) => value === 0)) continue;
        most = Math.max(most, measure(point));
      }
    }
    previous = row;
  }
  return most;
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, x, i) => sum + x * b[i]!, 0);
}

function derivative(curve: readonly number[]): number[] {
  return curve.slice(1).map((v, i) => (i + 1) * v);
}

function accumulate(
  result: number[],
  a: readonly number[],
  b: readonly number[],
  scale: number,
): void {
  for (let i: number = 0; i < a.length; ++i)
    for (let j: number = 0; j < b.length; ++j)
      result[i + j] = (result[i + j] ?? 0) + scale * a[i]! * b[j]!;
}

function evaluate(curve: readonly number[], t: number): number {
  let value: number = 0;
  for (let i: number = curve.length -
    1; i >= 0; --i)
    value = value * t + curve[i]!;
  return value;
}
