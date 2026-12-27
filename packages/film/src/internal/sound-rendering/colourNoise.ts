import { AutoMovieGeometryMath } from "@automovie/geometry";

import { AUTOMOVIE_ROOM_TONE } from "../room-tone/AUTOMOVIE_ROOM_TONE";
import type { IRoomToneSlope } from "../room-tone/IRoomToneSlope";
import { prepareRoomToneSlope } from "../room-tone/prepareRoomToneSlope";

/**
 * Give white noise, in place, a power spectrum proportional to a power of the
 * frequency. All its octaves together stay as loud as they were.
 *
 * Power that is constant over the frequency doubles with each octave, so a power
 * `p` of the frequency is a tilt of `p + 1` times 3.01 dB for each octave.
 */
export function colourNoise(
  samples: Float64Array,
  power: number,
  rate: number,
): Float64Array {
  const octaves: readonly number[] = AUTOMOVIE_ROOM_TONE.bandsHz.filter(
    (hz): boolean => hz < rate / 2,
  );
  const slope: readonly IRoomToneSlope[] = prepareRoomToneSlope(
    ((power + 1) * 10 * AutoMovieGeometryMath.log(2)) / Math.LN10,
    rate,
    octaves,
  );
  let whole: number = 0;
  let width: number = 0;
  for (const hz of octaves) {
    const cosine: number = AutoMovieGeometryMath.cos((2 * Math.PI * hz) / rate);
    whole += hz * slope.reduce((part, { b0, b1, a1 }): number =>
      (part * (b0 * b0 + b1 * b1 + 2 * b0 * b1 * cosine)) / (1 + a1 * a1 + 2 * a1 * cosine), 1);
    width += hz;
  }
  const gain: number = Math.sqrt(width / whole);
  for (const [order, { b0, b1, a1 }] of slope.entries()) {
    const scale: number = order === 0 ? gain : 1;
    let x: number = 0;
    let y: number = 0;
    for (let index: number = 0; index < samples.length; ++index) {
      const next: number = samples[index]! * scale;
      y = b0 * next + b1 * x - a1 * y;
      x = next;
      samples[index] = y;
    }
  }
  return samples;
}
