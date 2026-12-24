import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/** Visit the requested grid without inserting event times or a partial last step. */
export function visitSamples(
  producer: string,
  reader: Reader,
  at: Motion.IFrameComparison["at"],
  visit: (sample: Reader.ISample, instant: Reader.IInstant) => boolean | null,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const grid = "interval" in at ? at : null;
  const invalid = () => motionFailure(
    producer,
    "range",
    null,
    "a representable covered sampling grid",
    "The requested grid or measurement cannot be represented.",
  );
  if (grid && (!(grid.interval.start >= reader.interval.start && grid.interval.start <= grid.interval.end &&
    grid.interval.end <= reader.interval.end) ||
    !((grid.interval.end -
      grid.interval.start) * grid.rate.numerator / grid.rate.denominator <
      0xffff_ffff) ||
    !(Number.isSafeInteger(grid.rate.numerator) && grid.rate.numerator > 0 &&
      Number.isSafeInteger(grid.rate.denominator) && grid.rate.denominator > 0))) return invalid();
  let previous = -Infinity;
  for (let i = 0;; i++) {
    const instant = "filmSecond" in at
      ? at
      : {
          filmSecond: at.interval.start + i * at.rate.denominator / at.rate.numerator,
        };
    const { filmSecond } = instant;
    if (grid && filmSecond > grid.interval.end) break;
    if (!(filmSecond > previous)) return invalid();
    previous = filmSecond;
    const sample = reader.read(instant);
    if (!sample.success) return sample;
    const valid = visit(sample.value, instant);
    if (valid === null) return motionFailure(producer, "reference", filmSecond,
      "retained observations", "A required measurement is absent or ambiguous.");
    if (!valid) return invalid();
    if (!grid || filmSecond === grid.interval.end) break;
  }
  return { success: true, value: null };
}
