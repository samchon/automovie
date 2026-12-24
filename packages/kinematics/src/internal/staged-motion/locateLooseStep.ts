import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

/**
 * The step of a block at which the cubic begins that holds at a second, as seen from one
 * side. There is one for a block of two steps or more, and the only step for a block of one.
 */
export function locateLooseStep(
  { interval, step, points, places }: IAutoMovieStagedLoose,
  second: number,
  side: AutoMovieCompilerSide,
): number {
  const last: number = Math.max(0, places.length / (3 * points) - 2);
  let at: number = Math.min(
    Math.max(0, Math.floor((second - interval.start) / step)),
    last,
  );
  const begun = (number: number): boolean => (side === "right"
    ? interval.start + number * step <= second
    : interval.start + number * step < second);
  while (at < last && begun(at + 1)) ++at;
  while (at > 0 && !begun(at)) --at;
  return at;
}
