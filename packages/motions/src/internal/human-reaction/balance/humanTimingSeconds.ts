import type {
  IAutoMovieMotionHumanTiming,
  IAutoMovieMotionHumanTimingSpanSource,
} from "@automovie/interface";

import {
  HUMAN_TIMING_PAUSES,
} from "../../authored-motion-timing/HUMAN_TIMING_PAUSES";
import {
  prepareHumanTimingAimed,
} from "../../authored-motion-timing/prepareHumanTimingAimed";
import {
  humanTimingTransport,
} from "../../partner-contact/humanTimingTransport";
import { admitSpan } from "./human-timing-seconds/admitSpan";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/**
 * The seconds of a span.
 *
 * @param input The span, on any rung.
 * @returns Seconds.
 * @throws When a scale lies outside [0.5, 1.5], explicit seconds are
 *   negative, or an explicit source is empty.
 */
export function humanTimingSeconds(input: IAutoMovieMotionHumanTiming.Span): number {
  const span: IAutoMovieMotionHumanTimingSpanSource = admitSpan(input);
  switch (span.type) {
    case "pause":
      return HUMAN_TIMING_PAUSES[span.pause];
    case "travel":
      return span.width === undefined
        ? humanTimingTransport(span.distance)
        : prepareHumanTimingAimed(span.width)(span.distance);
    case "scaledPause":
      HumanMotionBound.within(
        "pause.scale",
        span.scale,
        0.5,
        1.5,
      );
      return HUMAN_TIMING_PAUSES[span.pause] * span.scale;
    case "seconds":
      if (span.source.trim() === "")
        throw createHumanMotionAbort({
          kind: "parameter",
          axis: "seconds.source",
          value: span.source,
          reason: "explicit seconds state their source",
          fix: "cite the study or measurement the seconds come from",
        });
      HumanMotionBound.least("seconds", span.seconds, 0, "s");
      return span.seconds;
  }
}
