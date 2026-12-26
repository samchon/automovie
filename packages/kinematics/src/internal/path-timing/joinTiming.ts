import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingPieces } from "./ITimingPieces";

/**
 * Join the timings of all stretches, with the pauses between them.
 *
 * @param least Least seconds of the whole way, or `null` when this is the fastest timing.
 * @param tight The limit that forbids less time.
 */
export function joinTiming(
  stretches: readonly ITimingPieces[],
  rests: readonly AutoMovieKinematicsPathTiming.IRest[],
  least: number | null,
  most: number | null,
  tight: AutoMovieKinematicsPathTiming.ITight | null,
): AutoMovieKinematicsPathTiming.ITiming {
  const times: number[] = [0];
  const coefficients: number[] = [];
  const wait = ({ at, seconds }: AutoMovieKinematicsPathTiming.IRest): void => {
    if (seconds === 0) return;
    times.push(times[times.length - 1] + seconds);
    coefficients.push(at, 0, 0, 0);
  };
  const inner: readonly AutoMovieKinematicsPathTiming.IRest[] = rests.filter(
    ({ at }): boolean => at > 0 && at < 1,
  );
  rests.filter(({ at }): boolean => at <= 0).forEach(wait);
  stretches.forEach((pieces: ITimingPieces, index: number): void => {
    const begin: number = times[times.length - 1]!;
    for (let i: number = 1; i < pieces.times.length; ++i)
      times.push(begin + pieces.times[i]!);
    for (let i: number = 0; i < pieces.coefficients.length; ++i)
      coefficients.push(pieces.coefficients[i]!);
    if (index < inner.length) wait(inner[index]!);
  });
  rests.filter(({ at }): boolean => at >= 1).forEach(wait);
  const duration: number = times[times.length - 1];
  const scalar = stretches.length === 1 && rests.every(({ seconds }) => seconds === 0)
    ? stretches[0]!.scalar
    : undefined;
  return {
    duration,
    least: least ?? duration,
    most,
    ...(scalar && { scalar }),
    progress: {
      kind: "scalar",
      width: 1,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
    tight,
  };
}
