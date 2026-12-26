import type { ITimingPieces } from "./ITimingPieces";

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
  const scale = (one: number, at: number): number => one / scales[at % 4]!;
  return {
    times: times.map((second: number): number => second * factor),
    coefficients: coefficients.map(scale),
    ...(scalar && {
      scalar: {
        track: scalar.track,
        curve: {
          ...scalar.curve,
          times: scalar.curve.times.map((second) => second * factor),
          coefficients: scalar.curve.coefficients.map(scale),
        },
      },
    }),
  };
}
