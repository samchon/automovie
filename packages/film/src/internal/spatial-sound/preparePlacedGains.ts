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
): (at: number) => ArrayLike<number> {
  if (place === undefined) return (): ArrayLike<number> => stage.everywhere;
  const { keys, referenceMeters }: IAutoMovieSoundPlace = place;
  const origin: number = sampleAtFrame(startFrame);
  const from: Float64Array = new Float64Array(stage.channels);
  const to: Float64Array = new Float64Array(stage.channels);
  const gains: Float64Array = new Float64Array(stage.channels);
  function write(position: IAutoMovieVector3, out: Float64Array): void {
    const metres: number = length(position);
    stage.place(metres > 0 ? scale(position, 1 / metres) : position, out);
    const level: number = Math.SQRT2 *
      (referenceMeters === undefined ? 1 : distanceGain(metres, referenceMeters));
    for (const [channel, gain] of out.entries()) out[channel] = gain * level;
  }
  let frame: number = startFrame - 1;
  let start: number = 0;
  let end: number = 0;
  let next: number = 0;
  return (at: number): ArrayLike<number> => {
    if (at >= end) {
      while (at >= end) {
        start = end;
        end = sampleAtFrame(++frame + 1) - origin;
      }
      while (next < keys.length && keys[next]!.frame <= frame) ++next;
      const before: IAutoMovieSoundPlace.IKey = keys[Math.max(0, next - 1)]!;
      const after: IAutoMovieSoundPlace.IKey | undefined = keys[next];
      const moving: boolean = next > 0 && after !== undefined && !after.cut;
      const step: IAutoMovieVector3 = moving
        ? scale(
            subtract(after!.position, before.position),
            1 / (after!.frame - before.frame),
          )
        : { x: 0, y: 0, z: 0 };
      write(
        add(before.position, scale(step, moving ? frame - before.frame : 0)),
        from,
      );
      write(
        add(before.position, scale(step, moving ? frame + 1 - before.frame : 0)),
        to,
      );
    }
    const share: number = (at - start) / (end - start);
    for (let channel: number = 0; channel < gains.length; ++channel)
      gains[channel] = from[channel]! + (to[channel]! - from[channel]!) * share;
    return gains;
  };
}
