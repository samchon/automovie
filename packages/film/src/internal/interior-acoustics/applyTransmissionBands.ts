import type { IAutoMovieProductionAcousticResponse } from "@automovie/interface";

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
): T {
  const firstGain: number = transmissionBands[0]!.gain;
  let uniform: boolean = true;
  for (let i: number = 1; i < transmissionBands.length; ++i) {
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
  );
  const gains: readonly number[] = split.times;
  if (gains.length <= 1) {
    const g: number = gains[0] ?? firstGain;
    for (let i: number = 0; i < samples.length; ++i) {
      output[i] = samples[i]! * g;
    }
    return output;
  }

  const pcmView: Float32Array =
    samples instanceof Float32Array ? samples : Float32Array.from(samples);
  const run = split.open(channels);
  const frames: number = samples.length / channels;
  for (let frame: number = 0; frame < frames; ++frame) {
    const base: number = frame * channels;
    const parts: readonly Float64Array[] = run(pcmView, base);
    for (let c: number = 0; c < channels; ++c) {
      let sum: number = 0;
      for (let g: number = 0; g < gains.length; ++g) {
        sum += parts[g]![c]! * gains[g]!;
      }
      output[base + c] = sum;
    }
  }
  return output;
}
