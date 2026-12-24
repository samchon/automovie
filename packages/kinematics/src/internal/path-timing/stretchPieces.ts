import type { ITimingPieces } from "./ITimingPieces";

/** The same course with its time multiplied by a factor. */
export function stretchPieces(
  { times, coefficients }: Pick<ITimingPieces, "times" | "coefficients">,
  factor: number,
): Pick<ITimingPieces, "times" | "coefficients"> {
  const scales: readonly number[] = [
    1,
    factor,
    factor ** 2,
    factor * factor ** 2,
  ];
  return {
    times: times.map((second: number): number => second * factor),
    coefficients: coefficients.map(
      (one: number, at: number): number => one / scales[at % 4],
    ),
  };
}
