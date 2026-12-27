import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";
import { scaleClockRatio } from "../production-clock/scaleClockRatio";
import type { ISoundFrameClock } from "./ISoundFrameClock";

export function speechEndFrame(
  clock: ISoundFrameClock,
  startFrame: number,
  samples: number,
): number {
  if (!Number.isSafeInteger(samples) || samples <= 0)
    throw new Error(
      `A speech span needs a positive whole sample count, but the line has ${samples} samples.`,
    );
  const frameRate: IAutoMovieProductionFrameRate =
    resolveProductionFrameRate(clock);
  const sampleRate: number = clock.sampleRate;
  const start: number = productionFrameBoundaryToGridTick({
    frame: startFrame,
    frameRate,
    ticksPerSecond: sampleRate,
    rounding: "nearest",
  });
  // Half ticks round forward. The first boundary rounding to at least
  // target is therefore the first at or beyond target minus half a tick.
  const target: bigint = BigInt(start) + BigInt(samples);
  const frame: number | null = scaleClockRatio(
    (2n * target - 1n) * BigInt(frameRate.numerator),
    2n * BigInt(frameRate.denominator) * BigInt(sampleRate),
    "ceiling",
  );
  if (frame === null)
    throw new RangeError("The speech end exceeds the safe frame range.");
  return frame;
}
