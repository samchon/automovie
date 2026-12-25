import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import { locateStatement } from "../finding-placing/locateStatement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IFreeContact } from "../schedule-setting/IFreeContact";
import { statementInterval } from "../schedule-setting/statementInterval";
import { speedsAsked } from "../target-solving/speedsAsked";
import type { IBaseRead } from "./IBaseRead";
import { isSameFrame } from "./isSameFrame";

/**
 * List every frame that is read from another movement than the played one, each once, with the
 * seconds from the first reading to the last one.
 *
 * It may stand inside another frame. One that stays where it was at another moment is read there, and
 * one with a delay that much earlier, but never before the staging.
 * A contact at a second that nobody states reads its target from the leaving to the last arrival,
 * because its second is looked for between them. A way that decides how long something lasts is read up to
 * the end of the staging, because its end is looked for too.
 */
export function listBaseReads(
  { staging, schedule: { seconds }, open }: Pick<ITimed, "staging" | "schedule" | "open">,
): readonly IBaseRead[] {
  const reads: IBaseRead[] = [];
  const walk = (
    frame: IAutoMovieResolvedFrame,
    interval: IAutoMovieMotionInterval,
    segments: IBaseRead["segments"],
    speeds: IBaseRead.ISpeeds,
  ): void => {
    if (frame.type !== "derived") return;
    if (frame.rule.type !== "base") {
      const { moment, rule } = frame;
      const wait: number = rule.type === "delayed" ? rule.seconds : 0;
      // A moment that never comes leaves nothing to read.
      if (moment !== -1 && Number.isNaN(seconds[moment]!)) return;
      const time: IAutoMovieMotionInterval = moment === -1
        ? {
            start:
              wait === 0
                ? interval.start
                : Math.max(seconds[0]!, interval.start - wait),
            end: interval.end,
          }
        : { start: seconds[moment]!, end: seconds[moment]! };
      frame.of.forEach((one) => walk(one, time, segments, speeds));
      return;
    }
    const index: number = reads.findIndex((one) =>
      isSameFrame(one.frame, frame),
    );
    if (index === -1) {
      reads.push({ frame, interval, segments, speeds });
      return;
    }
    const { interval: before, speeds: asked }: IBaseRead = reads[index]!;
    reads[index] = {
      ...reads[index]!,
      interval: { start: Math.min(before.start, interval.start), end: Math.max(before.end, interval.end) },
      speeds: speedsAsked.both(asked, speeds),
    };
  };
  const at = (moment: number): IAutoMovieMotionInterval => ({
    start: seconds[moment]!,
    end: seconds[moment]!,
  });

  staging.bodies.forEach(({ start, from }, body) => {
    if (start !== null) walk(start.in, at(from), ["bodies", body], {});
  });
  for (const { from, to, prefers, statement } of staging.durations) {
    if (
      prefers === null ||
      typeof prefers === "number" ||
      prefers.type === "curve"
    )
      continue;
    if (Number.isNaN(seconds[from]!) || Number.isNaN(seconds[to]!)) continue;
    const segments: IBaseRead["segments"] = statement === null
      ? []
      : locateStatement(staging.staging.statements, statement);
    if (prefers.type === "way") {
      const life: IAutoMovieMotionInterval = {
        start: seconds[from]!,
        end: Math.max(seconds[from]!, seconds[1]!),
      };
      walk(prefers.frame, life, segments, {});
      walk(prefers.in, life, segments, {});
      continue;
    }
    walk(prefers.frame, at(from), segments, {});
    walk(prefers.to, at(to), segments, {});
  }
  for (const [number, resolved] of staging.statements.entries()) {
    const { address, frames } = resolved;
    if (frames.length === 0) continue;
    const segments: IBaseRead["segments"] = locateStatement(
      staging.staging.statements,
      address,
    );
    const own: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    const contact: IFreeContact | undefined = open.find(
      ({ statement }) => statement === number,
    );
    const interval: IAutoMovieMotionInterval = contact === undefined
      ? own
      : {
          start: Math.min(own.start, seconds[contact.open.from]!),
          end: Math.max(own.end, seconds[contact.open.to]!),
        };
    const speeds: IBaseRead.ISpeeds = speedsAsked(resolved);
    frames.forEach((frame) => walk(frame, interval, segments, speeds));
  }
  return reads;
}
