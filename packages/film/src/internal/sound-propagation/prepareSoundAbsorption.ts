import type { IAutoMovieProductionSoundEvent, IAutoMovieWorkObserver } from "@automovie/interface";

import type { IFourier } from "../sound-spectrum/IFourier";
import type { IMinimumPhaseFilter } from "../sound-spectrum/IMinimumPhaseFilter";
import type { IMinimumPhaseSpectrum } from "../sound-spectrum/IMinimumPhaseSpectrum";
import { MINIMUM_PHASE_RING } from "../sound-spectrum/MINIMUM_PHASE_RING";
import { finalizeMinimumPhaseFilter } from "../sound-spectrum/finalizeMinimumPhaseFilter";
import { prepareFourier } from "../sound-spectrum/prepareFourier";
import { prepareMinimumPhaseSpectrum } from "../sound-spectrum/prepareMinimumPhaseSpectrum";
import type { IAbsorptionWork } from "./IAbsorptionWork";
import { MINIMUM_BAND_GAIN } from "./MINIMUM_BAND_GAIN";
import { absorbSound } from "./absorbSound";
import { bandGainDecibels } from "./bandGainDecibels";
import { interpolateBandDecibels } from "./interpolateBandDecibels";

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
  scope?: IAbsorptionWork,
  signalReleases?: (() => void)[],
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

  function proportionalScale(
    levels: Float64Array,
    base: IProportionalBase,
    work?: IAutoMovieWorkObserver,
  ): number | null {
    const ratio: number = levels[base.pivot]! / base.levels[base.pivot]!;
    // Same-distance perturbations that missed the exact kernel key must rebuild for exact parity.
    if (Math.abs(ratio - 1) <= PROPORTIONAL_DB_TOLERANCE) return null;
    for (let i: number = 0; i < levels.length; ++i) {
      work?.debit("operations");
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
    scope?: IAbsorptionWork,
    signalReleases?: (() => void)[],
  ): Float64Array => {
    const work: IAutoMovieWorkObserver | undefined = scope?.observer;
    const bands:
      | readonly { readonly hz: number; readonly gain: number }[]
      | undefined = propagation?.bandGains;
    if (!bands) return absorbSound(samples, propagation, sampleRate, undefined, work, signalReleases);
    if (sharedFourier === undefined)
      sharedFourier = prepareFourier(2 * MINIMUM_PHASE_RING, work);
    // Snapshot once so the filter uses the same values as its exact key.
    const count: number = bands.length;
    const releaseFrequencies: (() => void) | undefined = work?.reserve(count * Float64Array.BYTES_PER_ELEMENT);
    let releaseLevels: (() => void) | undefined;
    let releaseSpectrum: (() => void) | undefined;
    let filter: IMinimumPhaseFilter;
    try {
      releaseLevels = work?.reserve(count * Float64Array.BYTES_PER_ELEMENT);
      const frequencies: Float64Array = new Float64Array(count);
      const levels: Float64Array = new Float64Array(count);
      const parts: string[] = new Array<string>(1 + 2 * count);
      parts[0] = encodeFloat(sampleRate);
      for (let i: number = 0; i < count; ++i) {
        work?.debit("dependencies");
        const { hz, gain } = bands[i]!;
        frequencies[i] = hz;
        levels[i] = gain;
        parts[1 + 2 * i] = encodeFloat(hz);
        parts[2 + 2 * i] = encodeFloat(gain);
      }
      const key: string = parts.join(",");
      const cached: IMinimumPhaseFilter | undefined = kernels.get(key);
      if (cached !== undefined) filter = cached;
      else {
        work?.debit("attempts");
        work?.debit("operations", count);
        // Convert the saved gains to decibels only on a miss.
        const hzParts: string[] = new Array<string>(1 + count);
        hzParts[0] = parts[0]!;
        let unclamped: boolean = count > 0;
        let pivot: number = -1;
        let largest: number = 0;
        for (let i: number = 0; i < count; ++i) {
          hzParts[i + 1] = parts[1 + 2 * i]!;
          const gain: number = levels[i]!;
          if (gain <= MINIMUM_BAND_GAIN) unclamped = false;
          const level: number = bandGainDecibels(gain);
          levels[i] = level;
          const size: number = Math.abs(level);
          if (size > largest) {
            largest = size;
            pivot = i;
          }
        }
        const hzKey: string | undefined = unclamped ? hzParts.join(",") : undefined;
        const base: IProportionalBase | undefined = hzKey === undefined ? undefined : bases.get(hzKey);
        const scale: number | null = base ? proportionalScale(levels, base, work) : null;
        let spectrum: IMinimumPhaseSpectrum;
        if (base && scale !== null) spectrum = base.spectrum;
        else {
          // Two inclusive half spectra, plus the log frequencies used only during interpolation.
          releaseSpectrum = work?.reserve((sharedFourier.size + 2) * Float64Array.BYTES_PER_ELEMENT);
          const releasePlaces: (() => void) | undefined = work?.reserve(count * Float64Array.BYTES_PER_ELEMENT);
          try {
            spectrum = prepareMinimumPhaseSpectrum(
              interpolateBandDecibels(frequencies, levels),
              sampleRate,
              sharedFourier,
              work,
            );
          } finally {
            releasePlaces?.();
          }
          if (hzKey !== undefined && !base && pivot !== -1) {
            bases.set(hzKey, { levels, pivot, spectrum });
            if (scope && releaseLevels && releaseSpectrum) {
              scope.releases.push(releaseLevels, releaseSpectrum);
              releaseLevels = undefined;
              releaseSpectrum = undefined;
            }
          }
        }
        if (scope) scope.releases.push(scope.observer.reserve(2 * sharedFourier.size * Float64Array.BYTES_PER_ELEMENT));
        filter = finalizeMinimumPhaseFilter(spectrum, scale ?? 1, sharedFourier, work);
        kernels.set(key, filter);
      }
    } finally {
      releaseSpectrum?.();
      releaseLevels?.();
      releaseFrequencies?.();
    }
    if (work && signalReleases)
      signalReleases.push(work.reserve((samples.length + MINIMUM_PHASE_RING) * Float64Array.BYTES_PER_ELEMENT));
    return filter.apply(samples, work);
  };
}
