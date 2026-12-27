import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import type { IFourier } from "../sound-spectrum/IFourier";
import type { IMinimumPhaseFilter } from "../sound-spectrum/IMinimumPhaseFilter";
import { MINIMUM_PHASE_RING } from "../sound-spectrum/MINIMUM_PHASE_RING";
import { prepareFourier } from "../sound-spectrum/prepareFourier";
import { prepareMinimumPhaseFilter } from "../sound-spectrum/prepareMinimumPhaseFilter";
import { absorbSound } from "./absorbSound";
import { bandDecibels } from "./bandDecibels";

/**
 * Prepare request-scoped sound absorption that lazily shares one 16,384-point
 * FFT and reuses exact-match `(sampleRate, bandGains)` cepstral filter kernels.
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
      filter = prepareMinimumPhaseFilter(
        bandDecibels(bands),
        sampleRate,
        sharedFourier,
      );
      kernels.set(key, filter);
    }
    return filter.apply(samples);
  };
}
