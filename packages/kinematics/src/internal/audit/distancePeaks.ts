import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { comparisonFrames } from "./comparisonFrames";
import { visitSamples } from "./visitSamples";

export const distancePeaks: Motion["audit"]["distancePeaks"] = (
  reader,
  { pairs, at, above },
) => {
  const name = "motion.distancePeaks";
  if (!pairs.length || !Number.isFinite(above))
    return motionFailure(name, "parameter", null, "frame pairs and a finite threshold",
      "The distance observation has no pairs or threshold.");
  const frames = comparisonFrames(reader, name, pairs.flatMap((
    { first, second },
    index,
  ) =>
    [[index, first] as const, [index, second] as const]));
  if (!frames.success) return frames;
  const { point } = frames.value;
  const previous: number[] = [];
  const rising: boolean[] = [];
  let time = 0;
  const peaks: Motion.IDistancePeak[] = [];
  const result = visitSamples(name, reader, at, (sample, instant) => {
    for (let pair = 0; pair < pairs.length; ++pair) {
      const { first, second } = pairs[pair]!;
      const a = point(first, sample, instant), b = point(second, sample, instant);
      if (!a || !b) return null;
      const distance = V.distance(a, b);
      if (!Number.isFinite(distance)) return false;
      const value = previous[pair];
      if (
        value !== undefined && rising[pair] && value >= distance && value > above
      )
        peaks.push({ pair, value, filmSecond: time });
      rising[pair] = value !== undefined && distance > value;
      previous[pair] = distance;
    }
    time = instant.filmSecond;
    return true;
  });
  return result.success ? { success: true, value: peaks } : result;
};
