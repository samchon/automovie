import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * Tell the last second before a goal at which something held the frame that it wants.
 *
 * A relation holds a frame until it ends, and a goal at its moment. A relation that still holds
 * at the goal turns the frame along with it, so its begin counts. Without any of them the frame
 * was held last where its body begins.
 *
 * @param statement Number of the goal.
 */
export function heldBefore(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  statement: number,
): number {
  const wanted: IAutoMovieResolvedFrame = staging.statements[statement]!.frames[1]!;
  const { start: second }: IAutoMovieMotionInterval = statementInterval(
    staging,
    seconds,
    statement,
  );
  if (wanted.type !== "fixed" || wanted.body === -1) return seconds[0]!;
  const held: readonly number[] = staging.statements.flatMap((
    other,
    number,
  ): readonly number[] => {
    const { type } = other.statement;
    if (number === statement || (type !== "goal" && type !== "relation"))
      return [];
    const holds = (frame: IAutoMovieResolvedFrame): boolean =>
      frame.type === "fixed" && frame.body === wanted.body && frame.link === wanted.link;
    // A frame goal can use this link as its reference without holding it.
    if (other.statement.type === "goal" && other.statement.aim.type === "frame") {
      if (!holds(other.frames[1]!)) return [];
    } else if (!other.frames.some(holds)) return [];
    const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
    return [start, end].filter((one) => one < second);
  });
  return Math.max(seconds[staging.bodies[wanted.body]!.from]!, ...held);
}
