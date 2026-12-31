import { resampledFrames } from "./resampledFrames";
import { RESAMPLE_ZERO_CROSSINGS } from "./RESAMPLE_ZERO_CROSSINGS";

/**
 * Resamples one or more equal-length audio channels by band-limited
 * interpolation, computing each polyphase filter row once across all channels.
 *
 * Supply positive safe-integer rates in Hz. The rounded output length can be
 * zero. Samples outside each source are zero. With `to / from` reduced to
 * `L / M`, outputs `i` and `i + L` use the same fractional delay on inputs
 * `M` frames apart (Crochiere and Rabiner, Multirate Digital Signal Processing,
 * 1983, §3.3). Convolve one phase at a time across every channel while keeping
 * exact left-to-right accumulation and `sum * scale` rounding order.
 *
 * @param kernel Samples from zero through the final zero crossing, uniformly spaced.
 * @reference [torchaudio](https://github.com/pytorch/audio): the convolution phase by
 * phase
 */
export function resampleProductionChannels(
  channels: readonly Float32Array[],
  from: number,
  to: number,
  kernel: Float64Array,
): Float32Array[] {
  const channelCount: number = channels.length;
  if (channelCount === 0) return [];
  const sourceLength: number = channels[0]!.length;
  for (let ch: number = 1; ch < channelCount; ++ch) {
    if (channels[ch]!.length !== sourceLength)
      return channels.map(
        (channel: Float32Array): Float32Array =>
          resampleProductionChannels([channel], from, to, kernel)[0]!,
      );
  }

  const length: number = resampledFrames(sourceLength, from, to);
  const outputs: Float32Array[] = new Array<Float32Array>(channelCount);
  for (let ch: number = 0; ch < channelCount; ++ch)
    outputs[ch] = new Float32Array(length);
  if (length === 0) return outputs;

  // Set the cutoff to 90% of the lower Nyquist frequency. Downsampling
  // stretches the kernel and reduces its gain by the same factor.
  const scale: number = Math.min(1, to / from) * 0.9;
  const reach: number = Math.ceil(RESAMPLE_ZERO_CROSSINGS / scale);
  const density: number =
    (kernel.length - 1) / RESAMPLE_ZERO_CROSSINGS;

  /** Linearly interpolate within the windowed sinc's open support. */
  function kernelWeight(distance: number): number {
    const at: number = distance * density;
    const entry: number = Math.floor(at);
    const left: number = kernel[entry]!;
    return left + (at - entry) * (kernel[entry + 1]! - left);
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
    length > phases || channelCount > 1
      ? 2 * Math.min(reach, sourceLength - 1) + 1
      : 0,
  );
  /**
   * Populate `weights[0..count-1]` for one polyphase row, mirroring exact
   * symmetric taps when `fraction === 0` (`k <-> -k`) or `fraction === 0.5`
   * (`k <-> 1 - k`) while keeping identical weight order and summation order.
   */
  function fillWeights(
    firstCandidate: number,
    maximum: number,
    fraction: number,
    symmetricSum: number,
  ): { readonly first: number; readonly count: number } {
    let first: number = firstCandidate;
    let count: number = 0;
    if (symmetricSum < 0) {
      for (let offset: number = firstCandidate; offset <= maximum; ++offset) {
        const distance: number = Math.abs(fraction - offset) * scale;
        if (distance >= RESAMPLE_ZERO_CROSSINGS) continue;
        if (count === 0) first = offset;
        weights[count++] = kernelWeight(distance);
      }
      return { first, count };
    }
    for (let offset: number = firstCandidate; offset <= maximum; ++offset) {
      const distance: number = Math.abs(fraction - offset) * scale;
      if (distance >= RESAMPLE_ZERO_CROSSINGS) continue;
      if (count === 0) first = offset;
      const mirror: number = symmetricSum - offset - first;
      weights[count] =
        mirror >= 0 && mirror < count
          ? weights[mirror]!
          : kernelWeight(distance);
      ++count;
    }
    return { first, count };
  }

  let centre: number = 0;
  let remainder: number = 0;
  for (let index: number = 0; index < distinct; ++index) {
    const fraction: number = remainder / phases;
    const symmetricSum: number =
      remainder === 0 ? 0 : remainder * 2 === phases ? 1 : -1;
    const maximum: number = Math.min(reach, sourceLength - 1 - centre);
    if (index + phases >= length) {
      if (channelCount === 1) {
        // A single use across a single channel needs no row, even for a very wide decimation filter.
        const source: Float32Array = channels[0]!;
        let sum: number = 0;
        for (
          let offset: number = Math.max(-reach, -centre);
          offset <= maximum;
          ++offset
        ) {
          const distance: number = Math.abs(fraction - offset) * scale;
          if (distance < RESAMPLE_ZERO_CROSSINGS)
            sum += source[centre + offset]! * kernelWeight(distance);
        }
        outputs[0]![index] = sum * scale;
      } else {
        const { first, count } = fillWeights(
          Math.max(-reach, -centre),
          maximum,
          fraction,
          symmetricSum,
        );
        const head: number = centre + first;
        for (let ch: number = 0; ch < channelCount; ++ch) {
          const source: Float32Array = channels[ch]!;
          let sum: number = 0;
          for (let k: number = 0; k < count; ++k)
            sum += source[head + k]! * weights[k]!;
          outputs[ch]![index] = sum * scale;
        }
      }
    } else {
      // The first centre bounds the rightmost tap, the last the leftmost.
      const last: number =
        centre + Math.floor((length - 1 - index) / phases) * advance;
      const { first, count } = fillWeights(
        Math.max(-reach, -last),
        maximum,
        fraction,
        symmetricSum,
      );
      const startHead: number = centre + first;
      const limitHead: number = sourceLength - count;
      const count4: number = count - 3;
      for (let ch: number = 0; ch < channelCount; ++ch) {
        const source: Float32Array = channels[ch]!;
        const output: Float32Array = outputs[ch]!;
        let head: number = startHead;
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
    }

    // Advance the first centre of the next phase without forming index * M
    // or an overflowing remainder + carry.
    centre += stride;
    if (remainder >= phases - carry) {
      remainder -= phases - carry;
      ++centre;
    } else remainder += carry;
  }
  return outputs;
}
