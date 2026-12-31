import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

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
  filters?: colourNoise.IFilters,
  work?: IAutoMovieWorkObserver,
): Float64Array {
  const cached = filters?.get(power);
  if (!cached) work?.debit("attempts");
  const filter = cached ?? prepare(power, rate);
  if (!cached) filters?.set(power, filter);
  const { slope, gain } = filter;
  if (work) {
    const passes: number = Math.floor(slope.length / 4) + slope.length % 4;
    work.debit("operations", samples.length * slope.length);
    work.debit("traversed", 2 * passes * samples.byteLength);
  }
  return apply(samples, slope, gain);
}

export namespace colourNoise {
  /** One sample rate per mix. Filter histories belong to individual signals. */
  export type IFilters = Map<number, ReturnType<typeof prepare>>;
}

function prepare(power: number, rate: number): {
  readonly slope: readonly IRoomToneSlope[];
  readonly gain: number;
} {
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
  return { slope, gain: Math.sqrt(width / whole) };
}

function apply(
  samples: Float64Array,
  slope: readonly IRoomToneSlope[],
  gain: number,
): Float64Array {
  const total: number = samples.length;
  const sectionCount: number = slope.length;
  let sectionIndex: number = 0;
  // Fuse up to 4 register-held first-order IIR sections per pass (exact same
  // recurrence order as sequential passes, cutting memory passes ~4x).
  while (sectionIndex + 4 <= sectionCount) {
    const s0: IRoomToneSlope = slope[sectionIndex]!;
    const s1: IRoomToneSlope = slope[sectionIndex + 1]!;
    const s2: IRoomToneSlope = slope[sectionIndex + 2]!;
    const s3: IRoomToneSlope = slope[sectionIndex + 3]!;
    const scale: number = sectionIndex === 0 ? gain : 1;
    const b00: number = s0.b0, b10: number = s0.b1, a10: number = s0.a1;
    const b01: number = s1.b0, b11: number = s1.b1, a11: number = s1.a1;
    const b02: number = s2.b0, b12: number = s2.b1, a12: number = s2.a1;
    const b03: number = s3.b0, b13: number = s3.b1, a13: number = s3.a1;
    let x0: number = 0, y0: number = 0;
    let x1: number = 0, y1: number = 0;
    let x2: number = 0, y2: number = 0;
    let x3: number = 0, y3: number = 0;
    for (let index: number = 0; index < total; ++index) {
      const n: number = samples[index]! * scale;
      y0 = b00 * n + b10 * x0 - a10 * y0;
      x0 = n;
      y1 = b01 * y0 + b11 * x1 - a11 * y1;
      x1 = y0;
      y2 = b02 * y1 + b12 * x2 - a12 * y2;
      x2 = y1;
      y3 = b03 * y2 + b13 * x3 - a13 * y3;
      x3 = y2;
      samples[index] = y3;
    }
    sectionIndex += 4;
  }
  for (; sectionIndex < sectionCount; ++sectionIndex) {
    const { b0, b1, a1 } = slope[sectionIndex]!;
    const scale: number = sectionIndex === 0 ? gain : 1;
    let x: number = 0;
    let y: number = 0;
    for (let index: number = 0; index < total; ++index) {
      const next: number = samples[index]! * scale;
      y = b0 * next + b1 * x - a1 * y;
      x = next;
      samples[index] = y;
    }
  }
  return samples;
}
