import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";
import type { ISoundFrameClock } from "./ISoundFrameClock";
import type { ISoundLineFrames } from "./ISoundLineFrames";

/**
 * Read each boundary once. Binary32 samples can safely be squared and
 * accumulated in binary64 even over the whole addressable array. For
 * wider inputs carry the norm relative to the largest magnitude seen.
 *
 * @reference [LAPACK DLASSQ](https://www.netlib.org/lapack/explore-html/d8/d76/group__lassq.html):
 *   scaled sum of squares.
 */
export function dialogueFrameLevels(
  clock: ISoundFrameClock,
  line: ISoundLineFrames,
  samples: ArrayLike<number>,
): Float64Array {
  const frameRate = resolveProductionFrameRate(clock);
  const ticksPerSecond = clock.sampleRate;
  function tick(frame: number): number {
    return productionFrameBoundaryToGridTick({
      frame,
      frameRate,
      ticksPerSecond,
      rounding: "nearest",
    });
  }
  const origin: number = tick(line.startFrame);
  const levels: Float64Array = new Float64Array(
    Math.max(0, line.endFrame - line.startFrame),
  );
  let from = 0;
  const narrow = samples instanceof Float32Array;
  for (let index: number = 0; index < levels.length; ++index) {
    const to: number = tick(line.startFrame + index + 1) - origin;
    const end = Math.min(to, samples.length);
    let energy: number = 0;
    let scale = narrow ? 1 : 0;
    if (narrow) {
      for (let at = from; at < end; ++at) {
        const sample = samples[at]!;
        energy += sample * sample;
      }
    } else {
      for (let at = from; at < end; ++at) {
        const magnitude = Math.abs(samples[at]!);
        if (magnitude === 0) continue;
        if (magnitude > scale) {
          const ratio = scale / magnitude;
          energy = 1 + energy * ratio * ratio;
          scale = magnitude;
        } else {
          const ratio = magnitude / scale;
          energy += ratio * ratio;
        }
      }
    }
    levels[index] = to > from ? scale * Math.sqrt(energy / (to - from)) : 0;
    from = to;
  }
  return levels;
}
