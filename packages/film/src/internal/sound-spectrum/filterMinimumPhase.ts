import type { IFourier } from "./IFourier";
import { prepareMinimumPhaseFilter } from "./prepareMinimumPhaseFilter";

/**
 * Give each frequency of a signal its declared level, without a delay.
 *
 * The filter is the one of minimum phase: its answer starts with the signal and
 * is as short as its levels allow. Its spectrum comes from the levels alone. The
 * cepstrum, which is the inverse transform of the logarithm of the levels, has
 * its second half folded onto the first, and the exponential of its transform
 * is the filter. The signal passes it in parts as long as the ring of the filter, so
 * that the transforms keep their size however long the signal is.
 *
 * @reference Smith, "Spectral Audio Signal Processing", section "Minimum-Phase
 *   and Causal Cepstra",
 *   https://ccrma.stanford.edu/~jos/sasp/Minimum_Phase_Causal_Cepstra.html
 * @reference Smith, "Spectral Audio Signal Processing", section "Overlap-Add
 *   Decomposition",
 *   https://ccrma.stanford.edu/~jos/sasp/Overlap_Add_Decomposition.html
 * @param samples The signal.
 * @param decibels The finite level of the filter at each frequency in hertz, of
 *   which the first is zero.
 * @param sampleRate Samples per second.
 * @param fourier Optional prepared FFT of size `2 * MINIMUM_PHASE_RING`.
 * @returns The filtered signal with the ring of the filter after it.
 */
export function filterMinimumPhase(
  samples: Float64Array,
  decibels: (hz: number) => number,
  sampleRate: number,
  fourier?: IFourier,
): Float64Array {
  return prepareMinimumPhaseFilter(decibels, sampleRate, fourier).apply(samples);
}
