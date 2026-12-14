import type { IAutoMovieDisplayRows } from "@automovie/interface";

import { prepareSegment } from "../keyframes/keyframeSearch/prepareSegment";
import { DISPLAY_ROW_LANES } from "./DISPLAY_ROW_LANES";
import { displayRowInstant } from "./displayRowInstant";

/**
 * Prepare the reader of a performer's rows at any second of its clock.
 *
 * The instants `(f, s)` in instant-major order are the clock's keys. A second
 * on a key, or before the first or after the last, copies that instant's rows
 * exactly, as glTF holds a curve's end keys. Between two keys the reader
 * blends by `u = (t − t₀) / (t₁ − t₀)`: it lerps the translation and `a`
 * lanes as `(b − a)·u + a`, and nlerps the rotation, negating the later
 * rotation where the two dot below zero so the blend takes the shorter arc,
 * as ozz-animation's `Interpolates` with `NLerpEst` (744eb9d,
 * `src/animation/runtime/sampling_job.cc:427-450`,
 * `include/ozz/base/maths/soa_quaternion.h:146`) and three.js's
 * `Quaternion.slerpFlat` read it; the rows themselves are never flipped.
 *
 * Every key's instant is computed once here, as an ozz animation stores its
 * key times, so a read only searches and blends.
 *
 * @param rows The performer's rows, unchanged while the reader is in use.
 * @returns The reader, which writes every row's eight lanes at a second into
 *   the caller's output.
 */
export function prepareSampleDisplayRows(
  rows: IAutoMovieDisplayRows,
): (t: number, output: Float64Array) => void {
  const samples: number = rows.offsets.length;
  const keys: number = rows.frames * samples;
  const width: number = (rows.order.length + 1) * DISPLAY_ROW_LANES;
  const values: Float64Array = rows.values;
  const times: Float64Array = Float64Array.from(
    { length: keys },
    (_: unknown, key: number): number =>
      displayRowInstant(rows, Math.floor(key / samples), key % samples),
  );
  const timeAt = (key: number): number => times[key]!;
  const segment: ((t: number) => number) | null =
    keys < 2 ? null : prepareSegment(keys, timeAt, "next");
  const first: number = keys === 0 ? 0 : timeAt(0);
  const last: number = keys === 0 ? 0 : timeAt(keys - 1);
  const copy = (key: number, output: Float64Array): void => {
    output.set(values.subarray(key * width, (key + 1) * width));
  };
  return (t: number, output: Float64Array): void => {
    if (segment === null || t <= first) return copy(0, output);
    if (t >= last) return copy(keys - 1, output);
    const key: number = segment(t);
    const t0: number = timeAt(key);
    if (t === t0) return copy(key, output);
    const u: number = (t - t0) / (timeAt(key + 1) - t0);
    const a: number = key * width;
    const b: number = a + width;
    for (let lane: number = 0; lane < width; lane += DISPLAY_ROW_LANES) {
      for (let k: number = 0; k < 4; ++k)
        output[lane + k] =
          (values[b + lane + k]! - values[a + lane + k]!) * u +
          values[a + lane + k]!;
      const q0: number = a + lane + 4;
      const q1: number = b + lane + 4;
      const dot: number =
        values[q0]! * values[q1]! +
        values[q0 + 1]! * values[q1 + 1]! +
        values[q0 + 2]! * values[q1 + 2]! +
        values[q0 + 3]! * values[q1 + 3]!;
      const sign: number = dot < 0 ? -1 : 1;
      let length: number = 0;
      for (let k: number = 0; k < 4; ++k) {
        const value: number =
          (sign * values[q1 + k]! - values[q0 + k]!) * u + values[q0 + k]!;
        output[lane + 4 + k] = value;
        length += value * value;
      }
      const scale: number = 1 / Math.sqrt(length);
      for (let k: number = 4; k < 8; ++k) output[lane + k] *= scale;
    }
  };
}
