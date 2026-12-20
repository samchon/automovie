import type { IPeriodicBSplineTurns } from "./IPeriodicBSplineTurns";

/** Take the discrete Fourier transform, real and imaginary parts. */
export function transformPeriodicBSplineValues(
  values: readonly number[],
  turns: IPeriodicBSplineTurns,
): [Float64Array, Float64Array] {
  const count: number = values.length;
  const real: Float64Array = new Float64Array(count);
  const imaginary: Float64Array = new Float64Array(count);
  for (let q: number = 0; q < count; q++)
    for (let k: number = 0; k < count; k++) {
      real[q]! += values[k]! * turns.cos[q * count + k]!;
      imaginary[q]! -= values[k]! * turns.sin[q * count + k]!;
    }
  return [real, imaginary];
}
