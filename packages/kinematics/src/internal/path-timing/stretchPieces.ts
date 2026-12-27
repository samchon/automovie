import type { ITimingPieces } from "./ITimingPieces";
import { stretchCurve } from "./stretchCurve";

/** The same course with its time multiplied by a factor. */
export function stretchPieces(
  { times, coefficients, scalar }: ITimingPieces,
  factor: number,
): ITimingPieces {
  const scales: readonly number[] = [
    1,
    factor,
    factor * factor,
    factor * factor * factor,
  ];
  return {
    times: times.map((second: number): number => second * factor),
    coefficients: coefficients.map(
      (one: number, at: number): number => one / scales[at % 4]!,
    ),
    ...(scalar && { scalar: { ...scalar, curve: stretchCurve(scalar.curve, factor) } }),
  };
}
