import type { IAutoMovieMeasureLipSyncLag } from "@automovie/interface";

import { AutoMovieEngineLipSync } from "../../sound/AutoMovieEngineLipSync";
import type { IMeasureLipSyncLagBest } from "./IMeasureLipSyncLagBest";
import { standardizeSeries } from "./standardizeSeries";

export function measureLipSyncLag(
  props: IAutoMovieMeasureLipSyncLag.IProps,
): IAutoMovieMeasureLipSyncLag.IResult {
  const length: number = props.mouth.length;
  if (props.level.length !== length || props.fps <= 0)
    throw new Error(
      `A lip-sync measurement needs mouth and level series of one length and a positive rate, not ${length} and ${props.level.length} frames at ${props.fps} fps.`,
    );
  const mouth: Float64Array | null = standardizeSeries(props.mouth);
  const level: Float64Array | null = standardizeSeries(props.level);
  if (mouth === null || level === null)
    return {
      lagFrames: 0,
      lagMilliseconds: 0,
      correlation: 0,
      verdict: "inconclusive",
    };

  const reach: number = Math.ceil(
    AutoMovieEngineLipSync.windowSeconds * props.fps,
  );
  let best: IMeasureLipSyncLagBest = {
    lag: 0,
    correlation: -Infinity,
  };
  for (let step: number = 0; step <= reach; ++step)
    for (const lag of step === 0 ? [0] : [-step, step]) {
      let sum: number = 0;
      let count: number = 0;
      for (
        let t: number = Math.max(0, -lag);
        t < Math.min(length, length - lag);
        ++t
      ) {
        sum += mouth[t]! * level[t + lag]!;
        ++count;
      }
      const correlation: number = count === 0 ? -Infinity : sum / count;
      if (correlation > best.correlation) best = { lag, correlation };
    }

  const milliseconds: number = (best.lag * 1000) / props.fps;
  return {
    lagFrames: best.lag,
    lagMilliseconds: milliseconds,
    correlation: best.correlation,
    verdict:
      best.correlation < AutoMovieEngineLipSync.minimumCorrelation
        ? "inconclusive"
        : milliseconds >= AutoMovieEngineLipSync.leadMilliseconds &&
            milliseconds <= AutoMovieEngineLipSync.lagMilliseconds
          ? "pass"
          : "fail",
  };
}
