import type {
  IAutoMovieMotionHumanTiming,
  IAutoMovieMotionHumanTimingSpanSource,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_TIMING_PAUSES } from "../../authored-motion-timing/HUMAN_TIMING_PAUSES";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import { prepareHumanTimingAimed } from "../../authored-motion-timing/prepareHumanTimingAimed";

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
      AutoMovieMotionHumanRefusal.Bound.within(
        "pause.scale",
        span.scale,
        0.5,
        1.5,
      );
      return HUMAN_TIMING_PAUSES[span.pause] * span.scale;
    case "seconds":
      if (span.source.trim() === "")
        throw new Error("Explicit seconds state their source");
      AutoMovieMotionHumanRefusal.Bound.least("seconds", span.seconds, 0, "s");
      return span.seconds;
  }
}

/**
 * The tagged source of a span. A pause name is the pause shorthand, and the
 * untagged spans predate the tag; the type gives each saved form the others'
 * fields as `never`, so its own field tells them apart.
 */
function admitSpan(
  input: IAutoMovieMotionHumanTiming.Span,
): IAutoMovieMotionHumanTimingSpanSource {
  if (typeof input === "string") return { type: "pause", pause: input };
  if (input.type !== undefined) return input;
  if (input.pause !== undefined)
    return { type: "scaledPause", pause: input.pause, scale: input.scale };
  if (input.distance !== undefined)
    return {
      type: "travel",
      distance: input.distance,
      ...(input.width === undefined ? {} : { width: input.width }),
    };
  return { type: "seconds", seconds: input.seconds, source: input.source };
}
