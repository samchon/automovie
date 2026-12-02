import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";

/*
 * Every 0.2 s, and every heel strike and toe-off, labelled.
 */
export function locomotionCaseInstants(
  performance: ILocomotionPerformance,
  end: number,
): IMotionCaptureCase.ITime[] {
  const segment = performance.segments("w0")[0]!;
  const events: IMotionCaptureCase.ITime[] = segment.motion.events
    .filter((e) => /HeelStrike|ToeOff/.test(e.name))
    .map((e) => ({
      time: segment.offset + e.ratio * segment.motion.end,
      label: e.name.replace(/^(left|right)/, (m: string): string =>
        m === "left" ? "L " : "R ",
      ),
    }));
  const grid: IMotionCaptureCase.ITime[] = Array.from(
    { length: Math.floor(end / 0.2) + 1 },
    (_, k: number) => ({
      time: k * 0.2,
      label: `${(k * 0.2).toFixed(1)} s`,
    }),
  );
  return [...grid, ...events, { time: end, label: "end" }].sort(
    (a, b): number => a.time - b.time,
  );
}

/*
 * The part of a walking segment its instants are read from.
 */
interface ILocomotionSegment {
  /*
   * Film seconds the segment starts.
   */
  offset: IAutoMovieMotionHumanSegment["offset"];

  /*
   * Its prepared motion's events and end.
   */
  motion: Pick<IAutoMovieMotionHumanSegment["motion"], "events" | "end">;
}

/*
 * The performance's segments reader, all a walk's instants read.
 */
interface ILocomotionPerformance {
  /*
   * A subject's segments in order.
   */
  segments(subject: string): readonly ILocomotionSegment[];
}
