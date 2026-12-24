import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { visitSamples } from "./visitSamples";

export function samplePeak(
  producer: string,
  reader: Reader,
  at: Motion.IFrameComparison["at"],
  measure: (sample: Reader.ISample, instant: Reader.IInstant) => number | null,
  extremum: Motion.IFrameComparison["extremum"] = "maximum",
): ReturnType<Motion["audit"]["compareFrames"]> {
  let peak: Motion.IPeak | undefined;
  const result = visitSamples(producer, reader, at, (sample, instant) => {
    const value = measure(sample, instant);
    if (value === null) return null;
    if (!Number.isFinite(value)) return false;
    if (
      !peak || (extremum === "minimum" ? value < peak.value : value > peak.value)
    )
      peak = { value, filmSecond: instant.filmSecond };
    return true;
  });
  if (!result.success) return result;
  return peak
    ? { success: true, value: peak }
    : motionFailure(
        producer,
        "range",
        null,
        "at least one sample",
        "The requested interval contains no samples.",
      );
}
