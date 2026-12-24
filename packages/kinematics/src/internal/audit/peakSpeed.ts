import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieVector3,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { comparisonFrames } from "./comparisonFrames";
import { visitSamples } from "./visitSamples";

export const peakSpeed: Motion["audit"]["peakSpeed"] = (
  reader,
  { frames, at },
) => {
  const name = "motion.peakSpeed";
  if (!frames.length) return motionFailure(name, "parameter", null, "at least one frame",
    "The speed observation has no frames.");
  const prepared = comparisonFrames(reader, name, [...frames.entries()]);
  if (!prepared.success) return prepared;
  const { point } = prepared.value;
  const previous: IAutoMovieVector3[] = [];
  let time = 0;
  let peak: Motion.IPeak | undefined;
  const result = visitSamples(name, reader, at, (sample, instant) => {
    const { filmSecond } = instant;
    for (let index = 0; index < frames.length; ++index) {
      const current = point(frames[index]!, sample, instant);
      if (!current) return null;
      const prior = previous[index];
      if (prior) {
        const value = V.distance(prior, current) / (filmSecond - time);
        if (!Number.isFinite(value)) return false;
        if (!peak || value > peak.value) peak = { value, filmSecond };
      }
      previous[index] = current;
    }
    time = filmSecond;
    return true;
  });
  if (!result.success) return result;
  return peak
    ? { success: true, value: peak }
    : motionFailure(
        name,
        "range",
        null,
        "two consecutive samples",
        "The interval contains fewer than two samples.",
      );
};
