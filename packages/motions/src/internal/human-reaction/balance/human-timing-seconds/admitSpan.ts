import type {
  IAutoMovieMotionHumanTiming,
  IAutoMovieMotionHumanTimingSpanSource,
} from "@automovie/interface";

/**
 * The tagged source of a span. A pause name is the pause shorthand, and the
 * untagged spans predate the tag; the type gives each saved form the others'
 * fields as `never`, so its own field tells them apart.
 */
export function admitSpan(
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
