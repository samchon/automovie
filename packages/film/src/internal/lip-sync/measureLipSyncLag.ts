import type { IAutoMovieMeasureLipSyncLag } from "@automovie/interface";

import { AutoMovieFilmLipSync } from "../../sound/AutoMovieFilmLipSync";
import type { IMeasureLipSyncLagBest } from "./IMeasureLipSyncLagBest";
import { lipSyncWindowFrames } from "./lipSyncWindowFrames";
import { standardizeSeries } from "./standardizeSeries";

export function measureLipSyncLag(
  props: IAutoMovieMeasureLipSyncLag.IProps,
): IAutoMovieMeasureLipSyncLag.IResult {
  const length: number = props.channel.length;
  if (props.level.length !== length)
    throw new Error(
      `A lip-sync measurement needs channel and level series of one length, not ${length} and ${props.level.length} frames.`,
    );
  const reach: number = Math.min(
    length - 1,
    lipSyncWindowFrames(props.fps, props.windowSeconds),
  );
  const channel: Float64Array | null = standardizeSeries(props.channel);
  const level: Float64Array | null = standardizeSeries(props.level);
  let unread: number = 0;
  for (let t: number = 0; t < length; ++t) if (props.channel[t] === null) ++unread;
  if (channel === null || level === null)
    return {
      lagFrames: 0,
      lagMilliseconds: 0,
      correlation: 0,
      samples: 0,
      unread,
      constant: channel !== null ? "level" : level !== null ? "channel" : "both",
      verdict: "inconclusive",
    };

  let best: IMeasureLipSyncLagBest = {
    lag: 0,
    correlation: -Infinity,
    samples: 0,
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
        if (Number.isNaN(channel[t]!)) continue;
        sum += channel[t]! * level[t + lag]!;
        ++count;
      }
      const correlation: number = count === 0 ? -Infinity : sum / count;
      if (correlation > best.correlation)
        best = { lag, correlation, samples: count };
    }

  const milliseconds: number = (best.lag * 1000) / props.fps;
  return {
    lagFrames: best.lag,
    lagMilliseconds: milliseconds,
    correlation: best.correlation,
    samples: best.samples,
    unread,
    constant: null,
    verdict:
      best.correlation < props.minimumCorrelation
        ? "inconclusive"
        : milliseconds >= AutoMovieFilmLipSync.leadMilliseconds &&
            milliseconds <= AutoMovieFilmLipSync.lagMilliseconds
          ? "pass"
          : "fail",
  };
}
