import type { IAutoMovieProductionAcousticResponse, IAutoMovieWorkObserver } from "@automovie/interface";

import { prepareBandSplit } from "./prepareBandSplit";

/**
 * Apply per-band linear amplitude transmission gains (`#8846`) to interleaved
 * PCM using Linkwitz-Riley phase-coherent crossovers via `prepareBandSplit`.
 *
 * When only one band exists or every band shares the same gain (or all
 * crossovers exceed Nyquist), applies scalar multiplication directly with zero
 * crossover filter work.
 */
export function applyTransmissionBands<T extends Float32Array | Float64Array>(
  samples: T,
  channels: number,
  sampleRate: number,
  transmissionBands: readonly IAutoMovieProductionAcousticResponse.ITransmissionBand[],
  work?: IAutoMovieWorkObserver,
): T {
  work?.debit("dependencies");
  const firstGain: number = transmissionBands[0]!.gain;
  let uniform: boolean = true;
  for (let i: number = 1; i < transmissionBands.length; ++i) {
    work?.debit("dependencies");
    if (transmissionBands[i]!.gain !== firstGain) {
      uniform = false;
      break;
    }
  }
  const output: T = (
    samples instanceof Float64Array
      ? new Float64Array(samples.length)
      : new Float32Array(samples.length)
  ) as T;
  if (uniform) {
    work?.debit("operations", samples.length);
    work?.debit("traversed", 2 * samples.byteLength);
    for (let i: number = 0; i < samples.length; ++i) {
      output[i] = samples[i]! * firstGain;
    }
    return output;
  }

  // Reuse Linkwitz-Riley crossover grouping: distinct gains form one band group each.
  const split = prepareBandSplit(
    transmissionBands.map((band) => ({
      hz: band.hz,
      reverberationTimeSeconds: band.gain,
    })),
    sampleRate,
    work,
  );
  const gains: readonly number[] = split.times;
  if (gains.length <= 1) {
    const g: number = gains[0] ?? firstGain;
    work?.debit("operations", samples.length);
    work?.debit("traversed", 2 * samples.byteLength);
    for (let i: number = 0; i < samples.length; ++i) {
      output[i] = samples[i]! * g;
    }
    return output;
  }

  const copy: number = samples instanceof Float32Array ? 0 : samples.length * Float32Array.BYTES_PER_ELEMENT;
  const release: (() => void) | undefined = work?.reserve(copy + channels * gains.length * Float64Array.BYTES_PER_ELEMENT);
  try {
    if (copy) work?.debit("traversed", samples.byteLength + copy);
    const pcmView: Float32Array =
      samples instanceof Float32Array ? samples : Float32Array.from(samples);
    const run = split.open(channels);
    const frames: number = samples.length / channels;
    work?.debit("operations", 2 * samples.length * gains.length);
    work?.debit("traversed", pcmView.byteLength + output.byteLength + samples.length * gains.length * Float64Array.BYTES_PER_ELEMENT);
    for (let frame: number = 0; frame < frames; ++frame) {
      const base: number = frame * channels;
      const parts: readonly Float64Array[] = run(pcmView, base, work);
      for (let c: number = 0; c < channels; ++c) {
        let sum: number = 0;
        for (let g: number = 0; g < gains.length; ++g) {
          sum += parts[g]![c]! * gains[g]!;
        }
        output[base + c] = sum;
      }
    }
    return output;
  } finally {
    release?.();
  }
}
