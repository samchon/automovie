import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type { IAutoMovieRandom, IAutoMovieWorkObserver } from "@automovie/interface";

import { AUTOMOVIE_ROOM_TONE } from "./AUTOMOVIE_ROOM_TONE";
import type { IRoomToneSlope } from "./IRoomToneSlope";
import { prepareRoomToneSlope } from "./prepareRoomToneSlope";
import { roomToneRunIn } from "./roomToneRunIn";

/**
 * Make noise of a tilt with an RMS of one, whose end runs on into its start.
 *
 * The seed keys a stream of uniform noise that passes the slope of the tilt.
 * The slope runs until its start has died away before the first sample. A bed
 * longer than `AUTOMOVIE_ROOM_TONE.loopSeconds` gets a loop of that length: the
 * noise that would follow the end is crossfaded with equal power into the
 * start, so the repeat has no edge.
 */
export function createRoomToneLoop(props: {
  /** Seed of the noise. */
  seed: number;

  /** Samples per second. */
  rate: number;

  /** Samples that the bed needs. */
  length: number;
} & (
  /** Octave energy slope in dB per octave. */
  | { tilt: number }
  /** The prepared filter takes precedence over the declared tilt. */
  | { slope: readonly IRoomToneSlope[]; tilt?: number }
), work?: IAutoMovieWorkObserver, reserve?: (bytes: number) => void): Float64Array {
  const { rate } = props;
  const size: number = Math.min(
    props.length,
    Math.round(AUTOMOVIE_ROOM_TONE.loopSeconds * rate),
  );
  const fade: number = size < props.length
    ? Math.round(AUTOMOVIE_ROOM_TONE.crossfadeSeconds * rate)
    : 0;
  const slope: readonly IRoomToneSlope[] = "slope" in props
    ? props.slope
    : prepareRoomToneSlope(props.tilt, rate, AUTOMOVIE_ROOM_TONE.bandsHz);
  const runIn: number = roomToneRunIn(slope);
  const noise: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed(String(props.seed), "room-tone"),
  );
  const total: number = runIn + size + fade;
  reserve?.(total * Float64Array.BYTES_PER_ELEMENT);
  const samples: Float64Array = new Float64Array(total);
  const sectionCount: number = slope.length;
  if (work) {
    const passes: number = Math.ceil(sectionCount / 4) + (sectionCount < 4 ? 1 : 0);
    work.debit("operations", total * (1 + sectionCount));
    work.debit("traversed", total * (2 * passes - 1) * Float64Array.BYTES_PER_ELEMENT);
  }
  let sectionIndex: number = 0;

  // Fuse noise generation into the first register-held IIR pass (up to 4
  // first-order sections per pass) so the 4 MB buffer is streamed 2-3 times
  // instead of 10-11 times, with bit-for-bit identical recurrence order.
  if (sectionCount >= 4) {
    const s0: IRoomToneSlope = slope[0]!;
    const s1: IRoomToneSlope = slope[1]!;
    const s2: IRoomToneSlope = slope[2]!;
    const s3: IRoomToneSlope = slope[3]!;
    const b00: number = s0.b0, b10: number = s0.b1, a10: number = s0.a1;
    const b01: number = s1.b0, b11: number = s1.b1, a11: number = s1.a1;
    const b02: number = s2.b0, b12: number = s2.b1, a12: number = s2.a1;
    const b03: number = s3.b0, b13: number = s3.b1, a13: number = s3.a1;
    let x0: number = 0, y0: number = 0;
    let x1: number = 0, y1: number = 0;
    let x2: number = 0, y2: number = 0;
    let x3: number = 0, y3: number = 0;
    for (let index: number = 0; index < total; ++index) {
      const n: number = 2 * noise.float(index) - 1;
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
    sectionIndex = 4;
  } else {
    for (let index: number = 0; index < total; ++index)
      samples[index] = 2 * noise.float(index) - 1;
  }

  for (; sectionIndex + 4 <= sectionCount; sectionIndex += 4) {
    const s0: IRoomToneSlope = slope[sectionIndex]!;
    const s1: IRoomToneSlope = slope[sectionIndex + 1]!;
    const s2: IRoomToneSlope = slope[sectionIndex + 2]!;
    const s3: IRoomToneSlope = slope[sectionIndex + 3]!;
    const b00: number = s0.b0, b10: number = s0.b1, a10: number = s0.a1;
    const b01: number = s1.b0, b11: number = s1.b1, a11: number = s1.a1;
    const b02: number = s2.b0, b12: number = s2.b1, a12: number = s2.a1;
    const b03: number = s3.b0, b13: number = s3.b1, a13: number = s3.a1;
    let x0: number = 0, y0: number = 0;
    let x1: number = 0, y1: number = 0;
    let x2: number = 0, y2: number = 0;
    let x3: number = 0, y3: number = 0;
    for (let index: number = 0; index < total; ++index) {
      const n: number = samples[index]!;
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
  }

  const remaining: number = sectionCount - sectionIndex;
  if (remaining === 3) {
    const s0: IRoomToneSlope = slope[sectionIndex]!;
    const s1: IRoomToneSlope = slope[sectionIndex + 1]!;
    const s2: IRoomToneSlope = slope[sectionIndex + 2]!;
    const b00: number = s0.b0, b10: number = s0.b1, a10: number = s0.a1;
    const b01: number = s1.b0, b11: number = s1.b1, a11: number = s1.a1;
    const b02: number = s2.b0, b12: number = s2.b1, a12: number = s2.a1;
    let x0: number = 0, y0: number = 0;
    let x1: number = 0, y1: number = 0;
    let x2: number = 0, y2: number = 0;
    for (let index: number = 0; index < total; ++index) {
      const n: number = samples[index]!;
      y0 = b00 * n + b10 * x0 - a10 * y0;
      x0 = n;
      y1 = b01 * y0 + b11 * x1 - a11 * y1;
      x1 = y0;
      y2 = b02 * y1 + b12 * x2 - a12 * y2;
      x2 = y1;
      samples[index] = y2;
    }
  } else if (remaining === 2) {
    const s0: IRoomToneSlope = slope[sectionIndex]!;
    const s1: IRoomToneSlope = slope[sectionIndex + 1]!;
    const b00: number = s0.b0, b10: number = s0.b1, a10: number = s0.a1;
    const b01: number = s1.b0, b11: number = s1.b1, a11: number = s1.a1;
    let x0: number = 0, y0: number = 0;
    let x1: number = 0, y1: number = 0;
    for (let index: number = 0; index < total; ++index) {
      const n: number = samples[index]!;
      y0 = b00 * n + b10 * x0 - a10 * y0;
      x0 = n;
      y1 = b01 * y0 + b11 * x1 - a11 * y1;
      x1 = y0;
      samples[index] = y1;
    }
  } else if (remaining === 1) {
    const s0: IRoomToneSlope = slope[sectionIndex]!;
    const b00: number = s0.b0, b10: number = s0.b1, a10: number = s0.a1;
    let x0: number = 0, y0: number = 0;
    for (let index: number = 0; index < total; ++index) {
      const n: number = samples[index]!;
      y0 = b00 * n + b10 * x0 - a10 * y0;
      x0 = n;
      samples[index] = y0;
    }
  }

  const loop: Float64Array = samples.subarray(runIn, runIn + size);
  work?.debit("operations", fade + 2 * size);
  work?.debit("traversed", 3 * (fade + size) * Float64Array.BYTES_PER_ELEMENT);
  if (fade > 0) {
    const stepAngle: number = Math.PI / (2 * fade);
    const stepCos: number = AutoMovieGeometryMath.cos(stepAngle);
    const stepSin: number = AutoMovieGeometryMath.sin(stepAngle);
    let fadeCos: number = 1;
    let fadeSin: number = 0;
    for (let index: number = 0; index < fade; ++index) {
      if ((index & 1023) === 0) {
        const angle: number = stepAngle * (index + 0.5);
        fadeCos = AutoMovieGeometryMath.cos(angle);
        fadeSin = AutoMovieGeometryMath.sin(angle);
      }
      loop[index] =
        loop[index]! * fadeSin + samples[runIn + size + index]! * fadeCos;
      const nextCos: number = fadeCos * stepCos - fadeSin * stepSin;
      const nextSin: number = fadeSin * stepCos + fadeCos * stepSin;
      fadeCos = nextCos;
      fadeSin = nextSin;
    }
  }
  let energy: number = 0;
  for (let index: number = 0; index < size; ++index) {
    const sample: number = loop[index]!;
    energy += sample * sample;
  }
  const scale: number = energy > 0 ? Math.sqrt(size / energy) : 0;
  for (let index: number = 0; index < size; ++index)
    loop[index] = loop[index]! * scale;
  return loop;
}
