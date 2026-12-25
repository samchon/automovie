import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRandom,
} from "@automovie/geometry";
import type { IAutoMovieRandom } from "@automovie/interface";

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
  /** Octave energy slope in dB per octave. */
  tilt: number;

  /** Seed of the noise. */
  seed: number;

  /** Samples per second. */
  rate: number;

  /** Samples that the bed needs. */
  length: number;
}): Float64Array {
  const { rate } = props;
  const size: number = Math.min(
    props.length,
    Math.round(AUTOMOVIE_ROOM_TONE.loopSeconds * rate),
  );
  const fade: number = size < props.length
    ? Math.round(AUTOMOVIE_ROOM_TONE.crossfadeSeconds * rate)
    : 0;
  const slope: readonly IRoomToneSlope[] = prepareRoomToneSlope(
    props.tilt,
    rate,
    AUTOMOVIE_ROOM_TONE.bandsHz,
  );
  const runIn: number = roomToneRunIn(slope);
  const noise: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(
    AutoMovieGeometryRandom.deriveSeed(String(props.seed), "room-tone"),
  );
  const samples: Float64Array = Float64Array.from(
    { length: runIn + size + fade },
    (_: unknown, index: number): number => 2 * noise.float(index) - 1,
  );
  for (const { b0, b1, a1 } of slope) {
    let x1: number = 0;
    let y1: number = 0;
    for (let index: number = 0; index < samples.length; ++index) {
      const x: number = samples[index]!;
      y1 = b0 * x + b1 * x1 - a1 * y1;
      x1 = x;
      samples[index] = y1;
    }
  }
  const loop: Float64Array = samples.slice(runIn, runIn + size);
  for (let index: number = 0; index < fade; ++index) {
    const angle: number = (Math.PI / 2) * ((index + 0.5) / fade);
    loop[index] =
      loop[index]! * AutoMovieGeometryMath.sin(angle) +
      samples[runIn + size + index]! * AutoMovieGeometryMath.cos(angle);
  }
  let energy: number = 0;
  for (const sample of loop) energy += sample * sample;
  const scale: number = energy > 0 ? Math.sqrt(size / energy) : 0;
  return loop.map((sample: number): number => sample * scale);
}
