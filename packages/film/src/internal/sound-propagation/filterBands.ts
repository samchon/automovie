import type { IFourier } from "../sound-spectrum/IFourier";
import { filterMinimumPhase } from "../sound-spectrum/filterMinimumPhase";
import { bandDecibels } from "./bandDecibels";

/**
 * Give each frequency of a signal the level that its bands declare. Air delays
 * no band against another by an amount that is heard, so the filter adds none.
 *
 * @returns The filtered signal with the ring of the filter after it.
 */
export function filterBands(
  samples: Float64Array,
  bands: readonly { readonly hz: number; readonly gain: number }[],
  sampleRate: number,
  fourier?: IFourier,
): Float64Array {
  return filterMinimumPhase(samples, bandDecibels(bands), sampleRate, fourier);
}
