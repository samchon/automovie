import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieProductionAcousticResponse, IAutoMovieWorkObserver } from "@automovie/interface";

/**
 * Separate a room's input at the log midpoints between adjacent bands.
 * Each different decay time needs one network, even where its bands are
 * disjoint. If all times agree the source goes through unchanged.
 *
 * Two fourth-order Butterworth sections in series give a Linkwitz-Riley
 * crossover with 48 dB per octave asymptotically. At one octave from
 * the crossover its other branch has only 1/257 of the amplitude in the
 * analogue prototype. At the crossover both amplitudes are one half.
 * The sum is an allpass of half the order. Apply it to the earlier
 * branches too, so that the bands still add in phase.
 *
 * @reference [Rane, "Linkwitz-Riley Crossovers"](https://www.ranecommercial.com/legacy/note160.html)
 * @reference [Google, MultiCrossoverFilter](https://github.com/google/multichannel-audio-tools/blob/master/audio/dsp/hifi/multi_crossover_filter.h):
 *   phase compensation through later crossovers.
 */
export function prepareBandSplit(
  bands: readonly IAutoMovieProductionAcousticResponse.IBand[],
  sampleRate: number,
  work?: IAutoMovieWorkObserver,
): {
  readonly times: readonly number[];
  /** Frames after which nothing of the split's own decay is left to hear. */
  readonly ring: number;
  open(
    channels: number,
  ): (
    pcm: Float32Array,
    offset: number | null,
    trial?: IAutoMovieWorkObserver,
  ) => readonly Float64Array[];
} {
  const times: number[] = [];
  const timeIndices: Map<number, number> = new Map();
  const cuts: { group: number; prior: number; filter: ReturnType<typeof crossover> }[] = [];
  function group(time: number): number {
    const known: number | undefined = timeIndices.get(time);
    if (known !== undefined) return known;
    const index: number = times.length;
    times.push(time);
    timeIndices.set(time, index);
    return index;
  }
  let lowest = Infinity;
  let time = bands[0]!.reverberationTimeSeconds;
  for (let i = 1; i < bands.length; ++i) {
    const next = bands[i]!;
    if (next.reverberationTimeSeconds === time) continue;
    const hz = Math.sqrt(bands[i - 1]!.hz) * Math.sqrt(next.hz);
    if (hz >= sampleRate / 2) break;
    const prior = times.length;
    lowest = Math.min(lowest, hz);
    work?.debit("operations");
    cuts.push({
      prior,
      group: group(time),
      filter: crossover(hz / sampleRate),
    });
    time = next.reverberationTimeSeconds;
  }
  const last = group(time);
  return {
    times,
    // The slowest pole pair of the lowest crossover loses 200 dB in this time.
    ring: Math.ceil(
      (10 * Math.LN10 * sampleRate) /
        (2 * Math.PI * lowest * AutoMovieGeometryMath.cos(3 * Math.PI / 8)),
    ),
    open(channels) {
      const outputs = times.map(() => new Float64Array(channels));
      const steps = Array.from({ length: channels }, () =>
        cuts.map(({ filter, prior, group }) => ({
          group,
          earlier: Array.from({ length: prior }, () => filter.phase()),
          sum: filter.phase(),
          high: filter.high(),
        })));
      return (pcm, offset, trial) => {
        for (const output of outputs) output.fill(0);
        for (let c = 0; c < channels; ++c) {
          let input = offset === null ? 0 : pcm[offset + c]!;
          for (const { group, earlier, sum, high } of steps[c]!) {
            // Two sections per phase branch, plus four in the high pass.
            trial?.debit("operations", 2 * (earlier.length + 1) + 4);
            for (let j = 0; j < earlier.length; ++j)
              outputs[j]![c] = earlier[j]!(outputs[j]![c]!);
            const above = high(input);
            outputs[group]![c] = outputs[group]![c]! + (sum(input) - above);
            input = above;
          }
          outputs[last]![c] = outputs[last]![c]! + input;
        }
        return outputs;
      };
    },
  };
}

/**
 * The two pole pairs of a fourth-order Butterworth filter have angles
 * π/8 and 3π/8 from the negative real axis. Each section's allpass
 * numerator reverses its denominator.
 *
 * @reference [W3C Audio EQ Cookbook](https://www.w3.org/TR/audio-eq-cookbook/):
 *   high-pass and all-pass biquads, bandwidth specified by Q.
 */
function crossover(cycles: number) {
  const omega = 2 * Math.PI * cycles;
  const cosine = AutoMovieGeometryMath.cos(omega);
  const sine = AutoMovieGeometryMath.sin(omega);
  const pairs = [Math.PI / 8, 3 * Math.PI / 8].map((angle) => {
    const alpha = sine * AutoMovieGeometryMath.cos(angle);
    const a1 = -2 * cosine / (1 + alpha);
    const a2 = (1 - alpha) / (1 + alpha);
    const gain = (1 + cosine) / (2 * (1 + alpha));
    return {
      phase: () => section(a1, a2, a2, a1, 1),
      high: () => section(a1, a2, gain, -2 * gain, gain),
    };
  });
  return {
    phase() {
      const first = pairs[0]!.phase();
      const second = pairs[1]!.phase();
      return (x: number) => second(first(x));
    },
    high() {
      const first = pairs[0]!.high();
      const second = pairs[1]!.high();
      const third = pairs[0]!.high();
      const fourth = pairs[1]!.high();
      return (x: number) => fourth(third(second(first(x))));
    },
  };
}

/** Transposed direct form II, two samples of state per pole pair. */
function section(a1: number, a2: number, b0: number, b1: number, b2: number) {
  let recent = 0;
  let older = 0;
  return (x: number) => {
    const y = b0 * x + recent;
    recent = b1 * x - a1 * y + older;
    older = b2 * x - a2 * y;
    return y;
  };
}
