import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * The part of a time that is nearest to an interval that was asked for.
 *
 * An end outside the time goes to its nearest end. An interval that runs backwards
 * is read from its earlier end on.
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
  const clip = (second: number): number => Math.max(
    whole.start,
    Math.min(whole.end, second),
  );
  const [start, end]: readonly [number, number] = [
    clip(asked.start),
    clip(asked.end),
  ];
  return start <= end ? { start, end } : { start: end, end: start };
}
