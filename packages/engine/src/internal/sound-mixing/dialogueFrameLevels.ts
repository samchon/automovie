import type { AutoMovieEngineSound } from "../../sound/AutoMovieEngineSound";
import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";

export function dialogueFrameLevels(
  clock: AutoMovieEngineSound.IFrameClock,
  line: AutoMovieEngineSound.ILineFrames,
  samples: ArrayLike<number>,
): Float64Array {
  function tick(frame: number): number {
    return productionFrameBoundaryToGridTick({
      frame,
      frameRate: resolveProductionFrameRate(clock),
      ticksPerSecond: clock.sampleRate,
      rounding: "nearest",
    });
  }
  const origin: number = tick(line.startFrame);
  const levels: Float64Array = new Float64Array(
    Math.max(0, line.endFrame - line.startFrame),
  );
  for (let index: number = 0; index < levels.length; ++index) {
    const from: number = tick(line.startFrame + index) - origin;
    const to: number = tick(line.startFrame + index + 1) - origin;
    let energy: number = 0;
    for (let at: number = from; at < Math.min(to, samples.length); ++at)
      energy += samples[at]! * samples[at]!;
    levels[index] = to > from ? Math.sqrt(energy / (to - from)) : 0;
  }
  return levels;
}
