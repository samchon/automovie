import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ILooseRequest } from "./ILooseRequest";

/** A released joint can change its drive without being attached again. */
export function releaseWindows(
  { staging, schedule: { seconds } }: ITimed,
  members: readonly ILooseRequest.IMember[],
  interval: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionInterval[] {
  const joints = members.filter((member) => member.joints !== undefined);
  if (!joints.length) return [interval];
  const cuts: number[] = [];
  for (const [index, { statement, bodies }] of staging.statements.entries()) {
    if (statement.type !== "release") continue;
    const { start, end } = statementInterval(staging, seconds, index);
    if (
      start < end &&
      start < interval.end &&
      interval.start < end &&
      joints.some((member) =>
        member.part.body === bodies[0] &&
        seconds[member.from]! < end &&
        start < seconds[member.to]! &&
        member.joints!.some((joint) => statement.joints?.includes(joint) ?? true))
    )
      cuts.push(start, end);
  }
  if (!cuts.length) return [interval];
  const borders = secondsWithin(interval, cuts);
  return borders.slice(1).map((end, i) => ({ start: borders[i]!, end }));
}
