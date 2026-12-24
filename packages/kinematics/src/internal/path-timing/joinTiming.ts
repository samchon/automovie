import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingPieces } from "./ITimingPieces";

/**
 * Join the timings of all stretches, with the pauses between them.
 *
 * @param least Least seconds of the whole way, or `null` when this is the fastest timing.
 */
export function joinTiming(
  stretches: readonly ITimingPieces[],
  rests: readonly AutoMovieKinematicsPathTiming.IRest[],
  least: number | null,
  most: number | null,
): AutoMovieKinematicsPathTiming.ITiming {
  const times: number[] = [0];
  const coefficients: number[] = [];
  const limited: AutoMovieKinematicsPathTiming.ILimited[] = [];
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
    const begin: number = times[times.length - 1];
    for (const second of pieces.times.slice(1)) times.push(begin + second);
    coefficients.push(...pieces.coefficients);
    for (const { interval, track, by } of pieces.limited)
      limited.push({ interval: { start: begin + interval.start, end: begin + interval.end }, track, by });
    if (index < inner.length) wait(inner[index]);
  });
  rests.filter(({ at }): boolean => at >= 1).forEach(wait);
  const duration: number = times[times.length - 1];
  return {
    duration,
    least: least ?? duration,
    most,
    progress: {
      kind: "scalar",
      width: 1,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
    limited,
  };
}
