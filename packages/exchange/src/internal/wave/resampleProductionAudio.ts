import { RESAMPLE_KERNEL } from "./RESAMPLE_KERNEL";
import { resampleProductionChannels } from "./resampleProductionChannels";

/**
 * Resamples one channel of audio by band-limited interpolation.
 *
 * Supply positive safe-integer rates in Hz. The rounded output length can be
 * zero. Samples outside the source are zero. With `to / from` reduced to
 * `L / M`, outputs `i` and `i + L` use the same fractional delay on inputs
 * `M` frames apart (Crochiere and Rabiner, Multirate Digital Signal Processing,
 * 1983, §3.3). Convolve one phase at a time and write its strided outputs
 * directly into their time slots.
 *
 * @reference [torchaudio](https://github.com/pytorch/audio): the convolution phase by
 * phase
 */
export function resampleProductionAudio(
  source: Float32Array,
  from: number,
  to: number,
): Float32Array {
  return resampleProductionChannels([source], from, to, RESAMPLE_KERNEL)[0]!;
}
