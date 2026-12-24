import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingProfile } from "./ITimingProfile";

/** The timing of a profile: one quadratic of the time for each cell, without an error. */
export function profilePieces(
  { places, squares, reached }: ITimingProfile,
): ITimingPieces {
  const times: number[] = [0];
  const coefficients: number[] = [];
  const limited: AutoMovieKinematicsPathTiming.ILimited[] = [];
  for (let cell: number = 0; cell < places.length - 1; ++cell) {
    const width: number = places[cell + 1] - places[cell];
    const rate: number = Math.sqrt(squares[cell]);
    const start: number = times[cell];
    const end: number = start +
      (2 *
      width) / (rate +
      Math.sqrt(squares[cell + 1]));
    times.push(end);
    coefficients.push(
      places[cell],
      rate,
      (squares[cell + 1] - squares[cell]) / (4 * width),
      0,
    );
    const reach: ITimingProfile["reached"][number] = reached[cell];
    if (reach === null) continue;
    const last: AutoMovieKinematicsPathTiming.ILimited | undefined = limited.at(
      -1,
    );
    if (
      last !== undefined &&
      last.track === reach.track &&
      last.by === reach.by &&
      last.interval.end === start
    )
      limited[limited.length -
        1] =
        { ...last, interval: { start: last.interval.start, end } };
    else limited.push({ interval: { start, end }, ...reach });
  }
  return { times, coefficients, limited };
}
