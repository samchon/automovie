import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { jointRows } from "../joint-keeping/jointRows";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ILooseRequest } from "./ILooseRequest";

/** A released joint can change its drive without being attached again. */
export function releaseWindows(
  timed: ITimed,
  members: readonly ILooseRequest.IMember[],
  interval: IAutoMovieMotionInterval,
): readonly IAutoMovieMotionInterval[] {
  const { staging, schedule: { seconds } } = timed;
  const joints = new Map<number, ILooseRequest.IMember[]>();
  for (const member of members) {
    if (member.joints === undefined) continue;
    const body = member.part.body;
    const own = joints.get(body);
    if (own) own.push(member);
    else joints.set(body, [member]);
  }
  if (!joints.size) return [interval];
  const { releases } = jointRows(timed);
  const cuts: number[] = [];
  for (const [body, own] of joints)
    for (const index of releases.get(body) ?? []) {
      const { statement } = staging.statements[index]!;
      if (statement.type !== "release") continue;
      const { start, end } = statementInterval(staging, seconds, index);
      if (start < end && start < interval.end && interval.start < end &&
        own.some((member) =>
          seconds[member.from]! < end &&
          start < seconds[member.to]! &&
          member.joints!.some((joint) => statement.joints?.includes(joint) ?? true)))
        cuts.push(start, end);
    }
  if (!cuts.length) return [interval];
  const borders = secondsWithin(interval, cuts);
  return borders.slice(1).map((end, i) => ({ start: borders[i]!, end }));
}
