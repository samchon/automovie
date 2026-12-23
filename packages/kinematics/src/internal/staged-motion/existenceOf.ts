import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedSchedule,
} from "@automovie/interface";

/**
 * The seconds in which a body exists, or `null` when it never does.
 *
 * A body whose begin has no second never comes. One whose end has none stays to the end
 * of the staging.
 */
export function existenceOf(
  body: IAutoMovieResolvedBody,
  { seconds }: IAutoMovieResolvedSchedule,
): IAutoMovieMotionInterval | null {
  const start: number = seconds[body.from]!;
  const end: number = seconds[body.to]! <= seconds[1]! ? seconds[body.to]! : seconds[1]!;
  return start < end || (start === end && seconds[0]! === seconds[1]!) ? { start, end } : null;
}
