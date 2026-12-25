import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * The part of a time that is nearest to an interval that was asked for.
 *
 * An end outside the time goes to its nearest end, one that is no number to that end of the
 * time, and an interval that runs backwards is read from its earlier end on.
 *
 * @returns The asked interval itself when it lies inside.
 */
export function clipInterval(
  asked: IAutoMovieMotionInterval,
  whole: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval {
  if (
    asked.start >= whole.start &&
    asked.start <= asked.end &&
    asked.end <= whole.end
  )
    return asked;
  const clip = (second: number, otherwise: number): number =>
    Number.isNaN(second)
      ? otherwise
      : Math.min(Math.max(second, whole.start), whole.end);
  const [start, end]: readonly [number, number] = [
    clip(asked.start, whole.start),
    clip(asked.end, whole.end),
  ];
  return start <= end ? { start, end } : { start: end, end: start };
}
