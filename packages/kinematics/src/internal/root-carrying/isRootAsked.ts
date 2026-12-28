import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { approachOf } from "../target-solving/approachOf";

/**
 * Whether a goal or a path that may move the root of a body does so in an interval, as far as
 * the declaration tells it before anything is worked out.
 *
 * A goal moves it while it lasts and on the way there. The way sets off where the goal says so,
 * or where a statement that lasts let the root go.
 *
 * @param except Number of a statement that does not count.
 * @param reading Ordered declarations that may move this root when known by the caller.
 */
export function isRootAsked(
  { staging, reads, schedule: { seconds } }: ITimed,
  body: number,
  interval: IAutoMovieMotionInterval,
  except: number,
  reading: readonly number[] = [...staging.statements.keys()].filter(
    (number) =>
      reads.statements[number]!.may.some((one) => one.body === body && one.root),
  ),
): boolean {
  const lasting: readonly number[] = reading.flatMap((number) => {
    const { start, end }: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    return start < end ? [start, end] : [];
  });
  const kept: readonly number[] = [
    seconds[staging.bodies[body]!.from]!,
    ...lasting,
  ];
  return reading.some((number): boolean => {
    const { statement } = staging.statements[number]!;
    const { type } = statement;
    if (number === except || (type !== "goal" && type !== "path")) return false;
    const own: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (own.start < own.end && overlapInTime(own, interval)) return true;
    if (type === "path") return false;
    // A departure velocity goal at the start of an interval leads the body's root across it.
    if (
      statement.aim.type === "frame" &&
      statement.aim.velocity !== undefined &&
      own.start === interval.start &&
      interval.start < interval.end
    )
      return true;
    const from: number | null = approachOf(staging.statements[number]!)?.from ?? null;
    const leaves: number = from === null
      ? Math.max(...kept.filter((second) => second < own.start))
      : seconds[from]!;
    return leaves < interval.end && interval.start < own.start;
  });
}
