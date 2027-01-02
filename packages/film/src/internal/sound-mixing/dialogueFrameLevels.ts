import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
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
  fromFrame: number = line.startFrame,
  toFrame: number = line.endFrame,
  compact = false,
): Float64Array {
  const sampleClock = prepareSoundSampleClock(clock);
  const origin: number = sampleClock.at(line.startFrame);
  const start: number = Math.max(line.startFrame, fromFrame);
  const stop: number = Math.min(line.endFrame, toFrame);
  const first = compact ? start : line.startFrame;
  const levels = new Float64Array(Math.max(0, (compact ? stop : line.endFrame) - first));
  if (stop <= start) return levels;
  let from: number = sampleClock.at(start) - origin;
  const narrow = samples instanceof Float32Array;
  for (let frame: number = start; frame < stop; ++frame) {
    const to: number = sampleClock.at(frame + 1) - origin;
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
    levels[frame - first] =
      to > from ? scale * Math.sqrt(energy / (to - from)) : 0;
    from = to;
  }
  return levels;
}
