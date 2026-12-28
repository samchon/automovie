import type { IFourier } from "./IFourier";
import type { IMinimumPhaseFilter } from "./IMinimumPhaseFilter";
import { MINIMUM_PHASE_RING } from "./MINIMUM_PHASE_RING";
import { finalizeMinimumPhaseFilter } from "./finalizeMinimumPhaseFilter";
import { prepareFourier } from "./prepareFourier";
import { prepareMinimumPhaseSpectrum } from "./prepareMinimumPhaseSpectrum";

/**
 * Prepare a minimum-phase filter kernel from a declared frequency response.
 *
 * The cepstrum, which is the inverse transform of the logarithm of the levels,
 * has its second half folded onto the first, and the exponential of its
 * transform is truncated to `MINIMUM_PHASE_RING` samples before converting back
 * to the frequency domain. Reuse a shared `IFourier` of size
 * `2 * MINIMUM_PHASE_RING` across filters within the same request to avoid
 * recomputing twiddle tables.
 *
 * @reference Smith, "Spectral Audio Signal Processing", section "Minimum-Phase
 *   and Causal Cepstra",
 *   https://ccrma.stanford.edu/~jos/sasp/Minimum_Phase_Causal_Cepstra.html
 * @reference Smith, "Spectral Audio Signal Processing", section "Overlap-Add
 *   Decomposition",
 *   https://ccrma.stanford.edu/~jos/sasp/Overlap_Add_Decomposition.html
 * @param decibels The finite level of the filter at each frequency in hertz, of
 *   which the first is zero.
 * @param sampleRate Samples per second.
 * @param fourier Optional prepared FFT of size `2 * MINIMUM_PHASE_RING`.
 */
export function prepareMinimumPhaseFilter(
  decibels: (hz: number) => number,
  sampleRate: number,
  fourier: IFourier = prepareFourier(2 * MINIMUM_PHASE_RING),
): IMinimumPhaseFilter {
  return finalizeMinimumPhaseFilter(
    prepareMinimumPhaseSpectrum(decibels, sampleRate, fourier),
    1,
    fourier,
  );
}
