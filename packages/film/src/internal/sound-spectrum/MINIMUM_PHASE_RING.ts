/**
 * Zero-padded impulse-response ring tail in samples (`8192` samples: `170.7 ms`
 * at 48 kHz / `185.8 ms` at 44.1 kHz, giving `<= 5.86 Hz` FFT bin spacing and
 * spanning over 8 cycles of the lowest audible octave at ~47 Hz). Holds for
 * smooth octave-band attenuation curves across standard audio sample rates
 * (22.05-96 kHz); the returned array is truncated at `samples.length +
 * MINIMUM_PHASE_RING`.
 */
export const MINIMUM_PHASE_RING: number = 8192;
