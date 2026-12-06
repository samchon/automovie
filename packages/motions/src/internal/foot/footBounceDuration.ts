import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Measure the seconds for a positive whole `count` at `rate` beats per second. */
export function footBounceDuration(count: number, rate: number): number {
  const beats: number = AutoMovieMotionHumanRefusal.Bound.integer(
    "count",
    count,
  );
  const duration: number = beats / rate;
  if (rate <= 0 || duration <= 0 || duration === Infinity)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "rate",
      value: rate,
      reason: "the bounce rate must yield a finite positive duration",
      fix: "give a positive number of beats per second",
    });
  return duration;
}
