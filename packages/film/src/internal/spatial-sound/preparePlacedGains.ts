import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieSoundPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { distanceGain } from "../sound-propagation/distanceGain";
import type { ISoundStage } from "./ISoundStage";

const add = AutoMovieGeometryVector3.add;
const length = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Prepare the gain of each channel for a placed sound, read at its samples in
 * rising order. The place is taken at every film frame, and the gains run
 * straight between two of them. A sound straight ahead in a stereo pair is as
 * loud as one without a place.
 *
 * @param stage The loudspeakers of the mix.
 * @param place Where the sound lies, or undefined for one without a place.
 * @param startFrame The film frame of its first sample.
 * @param sampleAtFrame The first sample of a film frame.
 */
export function preparePlacedGains(
  stage: ISoundStage,
  place: IAutoMovieSoundPlace | undefined,
  startFrame: number,
  sampleAtFrame: (frame: number) => number,
  spreadMeters?: number,
  initialFrame?: number,
  reserve?: (bytes: number) => void,
): (at: number) => ArrayLike<number> {
  if (place === undefined) return (): ArrayLike<number> => stage.everywhere;
  const { keys, referenceMeters }: IAutoMovieSoundPlace = place;
  const origin: number = sampleAtFrame(startFrame);
  const halfSpread: number =
    spreadMeters !== undefined && spreadMeters > 0 && spreadMeters < Infinity
      ? spreadMeters * 0.5
      : 0;
  reserve?.(3 * stage.channels * Float64Array.BYTES_PER_ELEMENT);
  let from: Float64Array = new Float64Array(stage.channels);
  let to: Float64Array = new Float64Array(stage.channels);
  const gains: Float64Array = new Float64Array(stage.channels);
  function write(position: IAutoMovieVector3, out: Float64Array): void {
    const metres: number = length(position);
    stage.place(metres > 0 ? scale(position, 1 / metres) : position, out);
    if (halfSpread > 0) {
      const diffuseShare: number =
        metres > halfSpread ? halfSpread / metres : 1;
      const directShare: number = 1 - diffuseShare;
      // `stage.everywhere` has total power 2 (`sqrt(2 / full.length)` per full-range
      // speaker) while `stage.place` has total power 1 before the `Math.SQRT2` scale
      // below; halving `e * e` preserves exact constant total energy across any spread.
      for (let channel: number = 0; channel < out.length; ++channel) {
        const d: number = out[channel]!;
        const e: number = stage.everywhere[channel]!;
        out[channel] = Math.sqrt(directShare * d * d + diffuseShare * (e * e * 0.5));
      }
    }
    const level: number = Math.SQRT2 *
      (referenceMeters === undefined ? 1 : distanceGain(metres, referenceMeters));
    for (let channel: number = 0; channel < out.length; ++channel)
      out[channel] = out[channel]! * level;
  }
  const seekFrame: number =
    initialFrame !== undefined && initialFrame > startFrame
      ? initialFrame
      : startFrame;
  let frame: number = seekFrame - 1;
  let start: number = seekFrame > startFrame ? sampleAtFrame(seekFrame) - origin : 0;
  let end: number = start;
  // Binary-search initial key cursor at `seekFrame` so clipped room sends start in O(log K) without replaying the prefix (#9070).
  let next: number = 0;
  if (seekFrame > startFrame && keys.length > 0) {
    let low: number = 0;
    let high: number = keys.length;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (keys[mid]!.frame <= frame) low = mid + 1;
      else high = mid;
    }
    next = low;
  }
  let stationary: boolean = false;
  let stationaryKeyIndex: number = -1;
  let hasTo: boolean = false;
  let toFrame: number = -Infinity;
  let toKeyIndex: number = -1;
  let toNextIndex: number = -1;
  let step: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (at: number): ArrayLike<number> => {
    if (at < start) {
      frame = startFrame - 1;
      start = 0;
      end = 0;
      next = 0;
      stationary = false;
      stationaryKeyIndex = -1;
      hasTo = false;
    }
    if (at >= end) {
      while (at >= end) {
        start = end;
        end = sampleAtFrame(++frame + 1) - origin;
      }
      while (next < keys.length && keys[next]!.frame <= frame) ++next;
      const beforeIndex: number = Math.max(0, next - 1);
      const before: IAutoMovieSoundPlace.IKey = keys[beforeIndex]!;
      const after: IAutoMovieSoundPlace.IKey | undefined = keys[next];
      const moving: boolean = next > 0 && after !== undefined && !after.cut;
      if (!moving) {
        if (!stationary || stationaryKeyIndex !== beforeIndex) {
          write(
            {
              x: before.position.x + 0,
              y: before.position.y + 0,
              z: before.position.z + 0,
            },
            gains,
          );
          stationary = true;
          stationaryKeyIndex = beforeIndex;
          hasTo = false;
        }
      } else {
        stationary = false;
        if (
          hasTo &&
          frame === toFrame &&
          beforeIndex === toKeyIndex &&
          next === toNextIndex
        ) {
          const previous: Float64Array = from;
          from = to;
          to = previous;
        } else {
          step = scale(
            subtract(after!.position, before.position),
            1 / (after!.frame - before.frame),
          );
          write(
            add(before.position, scale(step, frame - before.frame)),
            from,
          );
        }
        write(
          add(before.position, scale(step, frame + 1 - before.frame)),
          to,
        );
        hasTo = true;
        toFrame = frame + 1;
        toKeyIndex = beforeIndex;
        toNextIndex = next;
      }
    }
    if (stationary) return gains;
    const share: number = (at - start) / (end - start);
    for (let channel: number = 0; channel < gains.length; ++channel)
      gains[channel] = from[channel]! + (to[channel]! - from[channel]!) * share;
    return gains;
  };
}
