import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

export function samplePeak(
  producer: string,
  reader: Reader,
  at: Motion.IFrameComparison["at"],
  measure: (sample: Reader.ISample, instant: Reader.IInstant) => number | null,
  extremum: Motion.IFrameComparison["extremum"] = "maximum",
): ReturnType<Motion["compareFrames"]> {
  const grid = "interval" in at ? at : null;
  const invalid = () => motionFailure(producer, "range", null,
    "a representable covered sampling grid", "The requested grid or measurement cannot be represented.");
  if (grid && (!(grid.interval.start >= reader.interval.start && grid.interval.start <= grid.interval.end &&
    grid.interval.end <= reader.interval.end) ||
    !((grid.interval.end - grid.interval.start) * grid.rate.numerator / grid.rate.denominator < 2 ** 32 - 1) ||
    ![grid.rate.numerator, grid.rate.denominator].every((n) => Number.isSafeInteger(n) && n > 0))) return invalid();
  let peak: Motion.IPeak | undefined;
  let previous = -Infinity;
  for (let i = 0; ; i++) {
    const instant = "filmSecond" in at ? at :
      { filmSecond: at.interval.start + i * at.rate.denominator / at.rate.numerator };
    const { filmSecond } = instant;
    if (grid && filmSecond > grid.interval.end) break;
    if (!(filmSecond > previous)) return invalid();
    previous = filmSecond;
    const sample = reader.read(instant);
    if (!sample.success) return sample;
    const value = measure(sample.value, instant);
    if (value === null) return motionFailure(producer, "reference", filmSecond,
      "retained observations", "A required measurement is absent or ambiguous.");
    if (!(Math.abs(value) <= Number.MAX_VALUE)) return invalid();
    if (!peak || (extremum === "minimum" ? value < peak.value : value > peak.value)) peak = { value, filmSecond };
    if (!grid || filmSecond === grid.interval.end) break;
  }
  return peak ? { success: true, value: peak } : invalid();
}
