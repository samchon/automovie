import type { IAutoMovieProductionSoundEvent, IAutoMovieWorkObserver } from "@automovie/interface";

import type { IFourier } from "../sound-spectrum/IFourier";
import { filterBands } from "./filterBands";
import { highFrequencyPole } from "./highFrequencyPole";

/**
 * Take from a sound what its medium absorbs on the way, by the law that its
 * propagation was derived with. A law of bands lets the sound ring on a little. A
 * medium that takes nothing gives the samples back as they are.
 */
export function absorbSound(
  samples: Float64Array,
  propagation: IAutoMovieProductionSoundEvent.IPropagation | undefined,
  sampleRate: number,
  fourier?: IFourier,
  work?: IAutoMovieWorkObserver,
  signalReleases?: (() => void)[],
): Float64Array {
  if (propagation?.bandGains)
    return filterBands(samples, propagation.bandGains, sampleRate, fourier);
  const gain: number = propagation?.highFrequencyGain ?? 1;
  if (gain >= 1) return samples;
  work?.debit("operations", 1 + 3 * samples.length);
  work?.debit("traversed", 2 * samples.byteLength);
  const pass: number = 1 - highFrequencyPole(gain, sampleRate);
  let filtered: number = 0;
  if (work && signalReleases) signalReleases.push(work.reserve(samples.byteLength));
  return samples.map((dry): number => {
    filtered += pass * (dry - filtered);
    return filtered;
  });
}
