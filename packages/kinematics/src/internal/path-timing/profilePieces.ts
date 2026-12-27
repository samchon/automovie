import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";

/** The timing of a profile: one quadratic of the time for each cell, without an error. */
export function profilePieces(
  { places, squares }: ITimingProfile,
): ITimingPieces {
  const times: number[] = [0];
  const coefficients: number[] = [];
  for (let cell: number = 0; cell < places.length - 1; ++cell) {
    const width: number = places[cell + 1] - places[cell];
    const rate: number = Math.sqrt(squares[cell]);
    times.push(
      times[cell] + (2 * width) / (rate + Math.sqrt(squares[cell + 1])),
    );
    coefficients.push(
      places[cell],
      rate,
      (squares[cell + 1] - squares[cell]) / (4 * width),
      0,
    );
  }
  return { times, coefficients };
}
