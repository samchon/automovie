import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import type { IFourier } from "../sound-spectrum/IFourier";
import type { IMinimumPhaseFilter } from "../sound-spectrum/IMinimumPhaseFilter";
import type { IMinimumPhaseSpectrum } from "../sound-spectrum/IMinimumPhaseSpectrum";
import { MINIMUM_PHASE_RING } from "../sound-spectrum/MINIMUM_PHASE_RING";
import { finalizeMinimumPhaseFilter } from "../sound-spectrum/finalizeMinimumPhaseFilter";
import { prepareFourier } from "../sound-spectrum/prepareFourier";
import { prepareMinimumPhaseFilter } from "../sound-spectrum/prepareMinimumPhaseFilter";
import { prepareMinimumPhaseSpectrum } from "../sound-spectrum/prepareMinimumPhaseSpectrum";
import { absorbSound } from "./absorbSound";

/** Matches the linear gain floor in `bandDecibels` (`-200 dB`). */
const MINIMUM_BAND_GAIN: number = 1e-10;

/**
 * Relative tolerance (`1e-12`) for verifying that two unclamped band-level
 * vectors are scalar multiples of one another (e.g., air loss at two distances
 * under the same atmosphere), well below 24-bit audio precision.
 */
const PROPORTIONAL_DB_TOLERANCE: number = 1e-12;

/** Cached base minimum-phase spectrum for one `(sampleRate, band frequencies)` layout. */
interface IProportionalBase {
  readonly levels: Float64Array;
  readonly pivot: number;
  readonly spectrum: IMinimumPhaseSpectrum;
}

/** Build the log-frequency decibel interpolator from already-read frequencies and levels. */
function interpolateBandDecibels(
  frequencies: Float64Array,
  levels: Float64Array,
): (hz: number) => number {
  const count: number = frequencies.length;
  const places: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i)
    places[i] = AutoMovieGeometryMath.log(frequencies[i]!) / Math.LN2;
  return (hz: number): number => {
    const place: number = AutoMovieGeometryMath.log(hz) / Math.LN2;
    let next: number = 0;
    while (next < count && places[next]! < place) ++next;
    if (next === 0) return levels[0]!;
    if (next === count) return levels[count - 1]!;
    const share: number =
      (place - places[next - 1]!) / (places[next]! - places[next - 1]!);
    return levels[next - 1]! + share * (levels[next]! - levels[next - 1]!);
  };
}

/**
 * Prepare request-scoped sound absorption that lazily shares one 16,384-point
 * FFT, reuses exact-match `(sampleRate, bandGains)` cepstral filter kernels,
 * and scales a cached base minimum-phase spectrum when unclamped band decibels
 * are proportional across distances (2 FFTs instead of 4 and 0 `log(hz)` calls).
 *
 * All state lives inside the returned closure and is discarded with the
 * request. Band-gain keys compare exact IEEE-754 binary64 bit patterns
 * (`Object.is` semantics, distinguishing `-0` from `+0` and any 1-ULP change).
 */
export function prepareSoundAbsorption(
  fourier?: IFourier,
): (
  samples: Float64Array,
  propagation: IAutoMovieProductionSoundEvent.IPropagation | undefined,
  sampleRate: number,
) => Float64Array {
  let sharedFourier: IFourier | undefined = fourier;
  const kernels: Map<string, IMinimumPhaseFilter> = new Map();
  const bases: Map<string, IProportionalBase> = new Map();
  const bitsFloat: Float64Array = new Float64Array(1);
  const bitsInt: Uint32Array = new Uint32Array(bitsFloat.buffer);

  function encodeFloat(value: number): string {
    bitsFloat[0] = value;
    return `${bitsInt[0]!}:${bitsInt[1]!}`;
  }

  function kernelKey(
    sampleRate: number,
    bands: readonly { readonly hz: number; readonly gain: number }[],
  ): string {
    const parts: string[] = new Array<string>(1 + 2 * bands.length);
    parts[0] = encodeFloat(sampleRate);
    for (let i: number = 0; i < bands.length; ++i) {
      const band: { readonly hz: number; readonly gain: number } = bands[i]!;
      parts[1 + 2 * i] = encodeFloat(band.hz);
      parts[2 + 2 * i] = encodeFloat(band.gain);
    }
    return parts.join(",");
  }

  function proportionalScale(
    levels: Float64Array,
    base: IProportionalBase,
  ): number | null {
    const ratio: number = levels[base.pivot]! / base.levels[base.pivot]!;
    // Same-distance perturbations that missed the exact kernel key must rebuild for exact parity.
    if (Math.abs(ratio - 1) <= PROPORTIONAL_DB_TOLERANCE) return null;
    for (let i: number = 0; i < levels.length; ++i) {
      const expected: number = base.levels[i]! * ratio;
      const limit: number =
        PROPORTIONAL_DB_TOLERANCE * Math.max(1, Math.abs(levels[i]!));
      if (Math.abs(levels[i]! - expected) > limit) return null;
    }
    return ratio;
  }

  return (
    samples: Float64Array,
    propagation: IAutoMovieProductionSoundEvent.IPropagation | undefined,
    sampleRate: number,
  ): Float64Array => {
    const bands:
      | readonly { readonly hz: number; readonly gain: number }[]
      | undefined = propagation?.bandGains;
    if (!bands) return absorbSound(samples, propagation, sampleRate);
    if (sharedFourier === undefined)
      sharedFourier = prepareFourier(2 * MINIMUM_PHASE_RING);
    const key: string = kernelKey(sampleRate, bands);
    let filter: IMinimumPhaseFilter | undefined = kernels.get(key);
    if (filter === undefined) {
      // Read each band once on cache miss to build layout key, unclamped check,
      // pivot and decibel levels in a single pass.
      const count: number = bands.length;
      const frequencies: Float64Array = new Float64Array(count);
      const levels: Float64Array = new Float64Array(count);
      const hzParts: string[] = new Array<string>(1 + count);
      hzParts[0] = encodeFloat(sampleRate);
      let unclamped: boolean = count > 0;
      let pivot: number = -1;
      let largest: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const band: { readonly hz: number; readonly gain: number } = bands[i]!;
        const hz: number = band.hz;
        const gain: number = band.gain;
        frequencies[i] = hz;
        hzParts[1 + i] = encodeFloat(hz);
        if (gain <= MINIMUM_BAND_GAIN) unclamped = false;
        const level: number =
          (20 * AutoMovieGeometryMath.log(Math.max(gain, MINIMUM_BAND_GAIN))) /
          Math.LN10;
        levels[i] = level;
        const size: number = Math.abs(level);
        if (size > largest) {
          largest = size;
          pivot = i;
        }
      }
      if (unclamped) {
        const hzKey: string = hzParts.join(",");
        const base: IProportionalBase | undefined = bases.get(hzKey);
        if (base !== undefined) {
          const scale: number | null = proportionalScale(levels, base);
          if (scale !== null)
            filter = finalizeMinimumPhaseFilter(
              base.spectrum,
              scale,
              sharedFourier,
            );
        } else if (pivot !== -1) {
          const spectrum: IMinimumPhaseSpectrum = prepareMinimumPhaseSpectrum(
            interpolateBandDecibels(frequencies, levels),
            sampleRate,
            sharedFourier,
          );
          bases.set(hzKey, { levels, pivot, spectrum });
          filter = finalizeMinimumPhaseFilter(spectrum, 1, sharedFourier);
        }
      }
      if (filter === undefined)
        filter = prepareMinimumPhaseFilter(
          interpolateBandDecibels(frequencies, levels),
          sampleRate,
          sharedFourier,
        );
      kernels.set(key, filter);
    }
    return filter.apply(samples);
  };
}
