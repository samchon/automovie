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
function rootReadingsOf(
  reads: ITimed["reads"],
  body: number,
): readonly number[] {
  const list: number[] = [];
  for (let number: number = 0; number < reads.statements.length; ++number) {
    const { may } = reads.statements[number]!;
    for (let i: number = 0; i < may.length; ++i) {
      const one = may[i]!;
      if (one.body === body && one.root) {
        list.push(number);
        break;
      }
    }
  }
  return list;
}

export function isRootAsked(
  { staging, reads, schedule: { seconds } }: ITimed,
  body: number,
  interval: IAutoMovieMotionInterval,
  except: number,
  reading: readonly number[] = rootReadingsOf(reads, body),
): boolean {
  if (reading.length === 0) return false;
  const kept: number[] = [seconds[staging.bodies[body]!.from]!];
  for (let i: number = 0; i < reading.length; ++i) {
    const { start, end }: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      reading[i]!,
    );
    if (start < end) kept.push(start, end);
  }
  for (let i: number = 0; i < reading.length; ++i) {
    const number: number = reading[i]!;
    const { statement } = staging.statements[number]!;
    const { type } = statement;
    if (number === except || (type !== "goal" && type !== "path")) continue;
    const own: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    if (own.start < own.end && overlapInTime(own, interval)) return true;
    if (type === "path") continue;
    // A departure velocity goal at the start of an interval leads the body's root across it.
    if (
      statement.aim.type === "frame" &&
      statement.aim.velocity !== undefined &&
      own.start === interval.start &&
      interval.start < interval.end
    )
      return true;
    const from: number | null = approachOf(staging.statements[number]!)?.from ?? null;
    let leaves: number;
    if (from === null) {
      leaves = -Infinity;
      for (let j: number = 0; j < kept.length; ++j) {
        const second: number = kept[j]!;
        if (second < own.start && second > leaves) leaves = second;
      }
    } else {
      leaves = seconds[from]!;
    }
    if (leaves < interval.end && interval.start < own.start) return true;
  }
  return false;
}
