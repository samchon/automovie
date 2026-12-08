import { IAutoMovieProductionFrameRate } from "@automovie/interface";

import type { AutoMovieEngineSound } from "../../sound/AutoMovieEngineSound";
import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";

export function speechEndFrame(
  clock: AutoMovieEngineSound.IFrameClock,
  startFrame: number,
  samples: number,
): number {
  if (samples <= 0)
    throw new Error(
      `A speech span needs a positive whole sample count, but the line has ${samples} samples.`,
    );
  const frameRate: IAutoMovieProductionFrameRate =
    resolveProductionFrameRate(clock);
  function tick(frame: number): number {
    return productionFrameBoundaryToGridTick({
      frame,
      frameRate,
      ticksPerSecond: clock.sampleRate,
      rounding: "nearest",
    });
  }
  const target: number = tick(startFrame) + samples;

  // The closed-form estimate floor(target · n / (d · rate)) lies within one
  // frame of the answer, because nearest rounding moves a boundary by at most
  // half a tick; the two loops settle that frame and each runs at most twice.
  let frame: number = Math.max(
    startFrame + 1,
    Math.floor(
      (target * frameRate.numerator) /
        (frameRate.denominator * clock.sampleRate),
    ),
  );
  while (tick(frame) < target) ++frame;
  while (frame - 1 > startFrame && tick(frame - 1) >= target) --frame;
  return frame;
}
