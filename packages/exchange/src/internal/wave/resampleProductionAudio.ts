import { RESAMPLE_KERNEL } from "./RESAMPLE_KERNEL";
import { RESAMPLE_ZERO_CROSSINGS } from "./RESAMPLE_ZERO_CROSSINGS";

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
 * @see https://github.com/pytorch/audio/blob/v2.5.1/src/torchaudio/functional/functional.py#L1288-L1304
 */
export function resampleProductionAudio(
  source: Float32Array,
  from: number,
  to: number,
): Float32Array {
  const sourceLength: number = source.length;
  // A floating-point product can round up to a half frame before division.
  // For positive rates, adding half the denominator rounds exact ties up.
  const rate: bigint = BigInt(from);
  const length: number = Number(
    (BigInt(sourceLength) * BigInt(to) + rate / 2n) / rate,
  );
  const output: Float32Array = new Float32Array(length);
  if (length === 0) return output;

  // Set the cutoff to 90% of the lower Nyquist frequency. Downsampling
  // stretches the kernel and reduces its gain by the same factor.
  const scale: number = Math.min(1, to / from) * 0.9;
  const reach: number = Math.ceil(RESAMPLE_ZERO_CROSSINGS / scale);
  const density: number = (RESAMPLE_KERNEL.length -
    1) /
    RESAMPLE_ZERO_CROSSINGS;

  /** Linearly interpolate within the windowed sinc's open support. */
  function kernelWeight(distance: number): number {
    const at: number = distance * density;
    const entry: number = Math.floor(at);
    const left: number = RESAMPLE_KERNEL[entry]!;
    return left + (at - entry) * (RESAMPLE_KERNEL[entry + 1]! - left);
  }

  // Reduce the rate pair by Euclid's algorithm.
  let divisor: number = from;
  let rest: number = to;
  while (rest !== 0) {
    const next: number = divisor % rest;
    divisor = rest;
    rest = next;
  }
  const phases: number = to / divisor;
  const advance: number = from / divisor;
  const stride: number = Math.floor(advance / phases);
  const carry: number = advance % phases;
  const distinct: number = Math.min(phases, length);

  // A tap connects two input indices, so its absolute offset is bounded
  // both by the filter radius and by the span of the source.
  const weights: Float64Array = new Float64Array(
    length > phases ? 2 * Math.min(reach, sourceLength - 1) + 1 : 0,
  );
  let centre: number = 0;
  let remainder: number = 0;
  for (let index: number = 0; index < distinct; ++index) {
    const fraction: number = remainder / phases;
    const maximum: number = Math.min(reach, sourceLength - 1 - centre);
    if (index + phases >= length) {
      // A single use needs no row, even for a very wide decimation filter.
      let sum: number = 0;
      for (let offset: number = Math.max(
        -reach,
        -centre,
      ); offset <= maximum; ++offset) {
        const distance: number = Math.abs(fraction - offset) * scale;
        if (distance < RESAMPLE_ZERO_CROSSINGS)
          sum += source[centre + offset]! * kernelWeight(distance);
      }
      output[index] = sum * scale;
    } else {
      // The first centre bounds the rightmost tap, the last the leftmost.
      const last: number =
        centre + Math.floor((length - 1 - index) / phases) * advance;
      let first: number = Math.max(-reach, -last);
      let count: number = 0;
      for (let offset: number = first; offset <= maximum; ++offset) {
        const distance: number = Math.abs(fraction - offset) * scale;
        if (distance >= RESAMPLE_ZERO_CROSSINGS) continue;
        if (count === 0) first = offset;
        weights[count++] = kernelWeight(distance);
      }
      let head: number = centre + first;
      let frame: number = index;
      while (frame < length && head < 0) {
        const end: number = Math.min(sourceLength, head + count);
        let sum: number = 0;
        for (let input: number = 0; input < end; ++input)
          sum += source[input]! * weights[input - head]!;
        output[frame] = sum * scale;
        head += advance;
        frame += phases;
      }
      const limitHead: number = sourceLength - count;
      const count4: number = count - 3;
      while (frame < length && head <= limitHead) {
        let sum: number = 0;
        let k: number = 0;
        while (k < count4) {
          sum =
            (((sum + source[head + k]! * weights[k]!) +
              source[head + k + 1]! * weights[k + 1]!) +
              source[head + k + 2]! * weights[k + 2]!) +
            source[head + k + 3]! * weights[k + 3]!;
          k += 4;
        }
        for (; k < count; ++k) sum += source[head + k]! * weights[k]!;
        output[frame] = sum * scale;
        head += advance;
        frame += phases;
      }
      while (frame < length) {
        const end: number = Math.min(sourceLength, head + count);
        let sum: number = 0;
        for (let input: number = Math.max(0, head); input < end; ++input)
          sum += source[input]! * weights[input - head]!;
        output[frame] = sum * scale;
        head += advance;
        frame += phases;
      }
    }

    // Advance the first centre of the next phase without forming index * M
    // or an overflowing remainder + carry.
    centre += stride;
    if (remainder >= phases - carry) {
      remainder -= phases - carry;
      ++centre;
    } else remainder += carry;
  }
  return output;
}
