import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomToneSlope } from "./IRoomToneSlope";
import { ROOM_TONE_TOLERANCE_DECIBELS } from "./ROOM_TONE_TOLERANCE_DECIBELS";
import { roomToneBandResponse } from "./roomToneBandResponse";
import { roomToneSlopePower } from "./roomToneSlopePower";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Fit the gains of octave bands behind a slope, so that each octave of the
 * output holds the energy the tilt gives it. The bands share one source, so
 * their complex responses add and the energies are quadratic in the gains.
 *
 * It starts from equal gains. Each try moves every gain by its own octave's
 * distance from the tilt; a try that makes the largest distance grow is dropped
 * and the step halved. It ends within the tolerance, or with the best gains
 * when the step no longer matters. Only the shape is fitted: the mean distance
 * is removed, because the level is set afterwards.
 */
export function fitRoomToneGains(props: {
  /** Slope in front of the bands. */
  slope: readonly IRoomToneSlope[];

  /** Bands without their gains, in the order of `bandsHz`. */
  bands: readonly Omit<IRoomToneBand, "gain">[];

  /** Octave centres in Hz, below half the rate. */
  bandsHz: readonly number[];

  /** Octave energy slope in dB per octave. */
  tilt: number;

  /** Sample rate in Hz. */
  rate: number;
}): { gains: readonly number[]; error: number } {
  const { slope, bands, bandsHz, tilt, rate } = props;
  const count: number = bands.length;
  const size: number = count * POINTS;
  const weights: Float64Array = new Float64Array(size);
  const real: Float64Array = new Float64Array(size * count);
  const imaginary: Float64Array = new Float64Array(size * count);
  const wanted: number[] = [];

  // The energy density of the tilt is a power of frequency; an octave cut by
  // half the rate is wanted with the energy of the part that is left.
  const exponent: number = tilt / (10 * Math.log10(2)) - 1;
  bandsHz.forEach((hz: number, octave: number): void => {
    const low: number = hz / Math.SQRT2;
    const ratio: number = Math.min(hz * Math.SQRT2, rate / 2) / low;
    let energy: number = 0;
    for (let index: number = 0; index < POINTS; ++index) {
      const at: number = octave * POINTS + index;
      const f: number = low * powBinary64(ratio, (index + 0.5) / POINTS);
      const width: number = (f * Math.log(ratio)) / POINTS;
      const omega: number = (2 * Math.PI * f) / rate;
      energy += width * powBinary64(f / 1000, exponent);
      weights[at] = width * roomToneSlopePower(slope, omega);
      bands.forEach((band: Omit<IRoomToneBand, "gain">, k: number): void => {
        const [re, im]: readonly [number, number] = roomToneBandResponse(
          band,
          omega,
        );
        real[at * count + k] = re;
        imaginary[at * count + k] = im;
      });
    }
    wanted.push(energy);
  });

  function distances(gains: readonly number[]): number[] {
    const levels: number[] = wanted.map(
      (target: number, octave: number): number => {
        let energy: number = 0;
        for (let index: number = 0; index < POINTS; ++index) {
          const at: number = octave * POINTS + index;
          let re: number = 0;
          let im: number = 0;
          for (let k: number = 0; k < count; ++k) {
            re += gains[k]! * real[at * count + k]!;
            im += gains[k]! * imaginary[at * count + k]!;
          }
          energy += weights[at]! * (re * re + im * im);
        }
        return 10 * Math.log10(energy / target);
      },
    );
    const mean: number =
      levels.reduce((sum: number, level: number): number => sum + level, 0) /
      count;
    return levels.map((level: number): number => level - mean);
  }
  function largest(values: readonly number[]): number {
    return Math.max(...values.map((value: number): number => Math.abs(value)));
  }

  let gains: number[] = bands.map((): number => 1);
  let distance: number[] = distances(gains);
  let error: number = largest(distance);
  let step: number = 1;
  while (error > ROOM_TONE_TOLERANCE_DECIBELS && step > 1e-3) {
    const tried: number[] = gains.map(
      (gain: number, k: number): number =>
        gain * powBinary64(10, (-step * distance[k]!) / 20),
    );
    const next: number[] = distances(tried);
    const nextError: number = largest(next);
    if (nextError < error) {
      gains = tried;
      distance = next;
      error = nextError;
    } else step /= 2;
  }
  return { gains, error };
}

/** Energy points in each octave; 512 move no octave by more than 0.0001 dB. */
const POINTS: number = 256;
