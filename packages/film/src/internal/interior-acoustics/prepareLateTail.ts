import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieProductionAcousticResponse, IAutoMovieWorkObserver } from "@automovie/interface";

import type { ILateTail } from "./ILateTail";
import { prepareBandSplit } from "./prepareBandSplit";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Prepare the late reverberation of one room and one sample clock.
 *
 * Sixteen delays or more feed each other through a matrix that keeps the energy, and
 * each loses 60 dB in one reverberation time. The lengths share no divisor, so
 * that the echoes grow dense without a common period. Channels enter and leave
 * with orthogonal signs.
 *
 * With two endpoints, complementary filters in each delay give low tones the
 * first time and the upper centre its own time. Interior bands require
 * independent decays. Split the input before the delays, sharing one set
 * of line lengths and channel signs.
 *
 * The energy of the tail is that of its source, reckoned as if every delay held
 * the same share. A band that sounds longer holds more by itself.
 *
 * @reference [Jot and Chaigne, "Digital Delay Networks for Designing Artificial Reverberators"](https://www.aes.org/e-lib/browse.cfm?elib=5663):
 *   the network and its filters.
 * @reference [Smith, "Physical Audio Signal Processing"](https://ccrma.stanford.edu/~jos/pasp/Feedback_Delay_Networks_FDN.html):
 *   feedback networks and delay lengths.
 * @reference [Smith, "Allpass Filter Sections"](https://www.dsprelated.com/freebooks/filters/Allpass_Filter_Sections.html):
 *   first-order allpass with one additional sample of delay.
 * @param reverberationSeconds Time until the level has fallen by 60 dB.
 * @param bands The same time of each band, by rising frequency. Absent, one time
 *   for all tones.
 * @param sampleRate Samples per second.
 * @param channels Channels of the source and of the tail, any number.
 * @param freeSeconds Mean time between two reflections in the room.
 */
export function prepareLateTail(
  reverberationSeconds: number,
  bands: readonly IAutoMovieProductionAcousticResponse.IBand[] | undefined,
  sampleRate: number,
  channels: number,
  freeSeconds: number,
  work?: IAutoMovieWorkObserver,
): ILateTail {
  work?.debit("operations");
  const free: number = freeSeconds * sampleRate;
  // A power of two for the fast Hadamard transform, whose rows give each
  // channel its own signs at both ends.
  let count: number = MINIMUM_DELAY_LINES;
  while (count < 2 * (channels + 1)) count *= 2;
  const invSqrt: number = 1 / Math.sqrt(count);
  const lengths = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    // From half to twice the mean, in equal ratios.
    const wanted: number = Math.round(
      free * powBinary64(DELAY_SPAN_RATIO, i / (count - 1) - 0.5),
    );
    let length: number = Math.max(wanted, (i > 0 ? lengths[i - 1]! : 0) + 1);
    let coprime: boolean = false;
    while (!coprime) {
      // No array can reach this delay. Incrementing it would no longer
      // advance by one sample.
      if (length > Number.MAX_SAFE_INTEGER)
        return { frames: Infinity, add: () => {} };
      coprime = true;
      for (let j: number = 0; j < i; ++j) {
        work?.debit("operations");
        if (divisor(lengths[j]!, length) > 1) {
          ++length;
          coprime = false;
          break;
        }
      }
    }
    lengths[i] = length;
  }
  // One pass of length d leaves g(d) = 10^(-3d / (rate T)). Under
  // uniform scattering the injected squared norm must replace the lost
  // share 1 - sum(g²) / count. Weight the injection in proportion to g
  // relative to the shortest path, which always has relative weight one,
  // even when every absolute feedback coefficient rounds to zero.
  function weights(seconds: number): [Float64Array, Float64Array] {
    const feedback: Float64Array = new Float64Array(count);
    const entry: Float64Array = new Float64Array(count);
    const first: number = lengths[0]!;
    const frames: number = sampleRate * seconds;
    const earliest: number = powBinary64(10, (-3 * first) / frames);
    let squared: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const weight: number = i === 0
        ? 1
        : powBinary64(10, (-3 * (lengths[i]! - first)) / frames);
      feedback[i] = earliest * weight;
      entry[i] = weight;
      squared += weight * weight;
    }
    const lost: number = 1 - (earliest * earliest * squared) / count;
    const amplitude: number = Math.sqrt(
      (seconds / reverberationSeconds) * lost / (squared * channels),
    );
    for (let i: number = 0; i < count; ++i) entry[i] = entry[i]! * amplitude;
    return [feedback, entry];
  }
  const low: number = bands?.[0]?.reverberationTimeSeconds ??
    reverberationSeconds;
  const split = bands && bands.length > 2
    ? prepareBandSplit(bands, sampleRate, work)
    : null;
  const endpoint = split ? undefined : bands?.at(-1);
  const hz = endpoint?.hz ?? 0;
  const high = endpoint?.reverberationTimeSeconds ?? low;
  const times = split?.times ?? [low];
  const branches = times.map(weights);
  const upper = high === low ? null : weights(high);
  const cosine: number = upper === null
    ? 0
    : AutoMovieGeometryMath.cos(
        (2 * Math.PI * Math.min(hz, sampleRate / 2)) / sampleRate,
      );
  const longest = times.reduce((a, b) => Math.max(a, b), high);
  const frames: number = Math.ceil(longest * sampleRate) + lengths[0]!;
  // mix(state, invSqrt) computes invSqrt * (-1)^popcount(r) * sum_i (-1)^popcount(r & i) * state[i],
  // so exit row r = count / 2 + c is read directly from the mixed state without a dot product.
  const sqrtCount: number = Math.sqrt(count);
  const exitScale: Float64Array = Float64Array.from(
    { length: channels },
    (_, c): number => rowSign(count / 2 + c) * sqrtCount,
  );
  // Entry rows 1..channels only depend on bits below span, so their sum repeats every span lines.
  let span: number = 2;
  while (span <= channels) span *= 2;
  const entryMask: number = span - 1;
  return {
    frames,
    add: (samples, from, to, output, gain, trial): void => {
      // Silence at either end of the source sounds nowhere in its tail.
      let first: number = from * channels;
      while (first < (to + 1) * channels && samples[first] === 0) ++first;
      first = Math.floor(first / channels);
      if (first > to) return;
      let last: number = (to + 1) * channels - 1;
      while (samples[last] === 0) --last;
      last = Math.floor(last / channels);
      const end: number = Math.min(last + frames, output.length / channels - 1);
      if (end - first < lengths[0]!) return;
      const releases: (() => void)[] | undefined = trial && [];
      // Delay indices, state, input, optional upper-band history and split outputs.
      if (trial && releases) {
        const scratch: number = (upper ? 4 : 2) * count + span +
          (branches.length > 1 ? channels * branches.length : 0);
        releases.push(trial.reserve(scratch * Float64Array.BYTES_PER_ELEMENT));
      }
      try {
        const separate = branches.length > 1 ? split!.open(channels) : null;
        const fed: number = separate ? last + split!.ring : last;
        // A line outside the delivered interval is silent and needs no
        // storage. All active branches advance through the same delays.
        const banks = branches.map(() => Array.from(lengths, (length) => {
          if (length > end - first) return null;
          if (trial && releases) releases.push(trial.reserve(length * Float64Array.BYTES_PER_ELEMENT));
          return new Float64Array(length);
        }));
        const places = new Float64Array(count);
        const previous: Float64Array = new Float64Array(upper ? count : 0);
        const older: Float64Array = new Float64Array(upper ? count : 0);
        const source: Float64Array = new Float64Array(span);
        const state: Float64Array = new Float64Array(count);
        const exitOffset: number = count / 2;
        function advance(
          frame: number,
          branch: number,
          input: Float64Array | undefined,
        ): void {
          trial?.debit("operations", count);
          const lines = banks[branch]!;
          const [feedback, entry] = branches[branch]!;
          for (let i: number = 0; i < count; ++i)
            state[i] = lines[i]?.[places[i]!] ?? 0;
          mix(state, invSqrt);
          const frameBase: number = frame * channels;
          for (let c: number = 0; c < channels; ++c) {
            const at: number = frameBase + c;
            output[at] = output[at]! + state[exitOffset + c]! * exitScale[c]! * gain;
          }
          const feeding: boolean = frame <= fed;
          if (feeding) {
            source.fill(0);
            for (let c: number = 0; c < channels; ++c)
              source[1 + c] = input ? input[c]! : samples[frameBase + c]!;
            transformEntries(source);
          }
          for (let i: number = 0; i < count; ++i) {
            const line = lines[i];
            if (!line) continue;
            const place: number = places[i]!;
            const injected: number = feeding ? source[i & entryMask]! : 0;
            const lower: number = feeding
              ? feedback[i]! * state[i]! + entry[i]! * injected
              : feedback[i]! * state[i]!;
            if (upper === null) line[place] = lower;
            else {
              // A = z^-1 (z^-1 - c) / (1 - c z^-1) has unit magnitude,
              // +1 at DC and -1 at the upper centre. Mixing (L+H)/2 with
              // A (L-H)/2 bounds feedback by max(L,H), even if one is zero.
              const higher: number = feeding
                ? upper[0][i]! * state[i]! + upper[1][i]! * injected
                : upper[0][i]! * state[i]!;
              const shifted: number = older[i]! - cosine * previous[i]!;
              older[i] = previous[i]! + cosine * shifted;
              previous[i] = (lower - higher) / 2;
              line[place] = (lower + higher) / 2 + shifted;
            }
          }
        }
        // Each band falls by 60 dB in its own time, and is then left out like the
        // whole tail after the longest.
        const ends: readonly number[] = times.map((seconds): number =>
          branches.length > 1 ? last + Math.ceil(seconds * sampleRate) + lengths[0]! : end);
        for (let frame = first; frame <= end; ++frame) {
          // Feeding zeros after the last source frame includes the
          // crossover's own decay in the delivered interval.
          const input = frame <= fed
            ? separate?.(samples, frame <= last ? frame * channels : null, trial)
            : undefined;
          for (let b = 0; b < branches.length; ++b)
            if (frame <= ends[b]!) advance(frame, b, input?.[b]);
          for (let i: number = 0; i < count; ++i) {
            const next: number = places[i]! + 1;
            places[i] = next === lengths[i] ? 0 : next;
          }
        }
      } finally {
        if (releases) for (const release of releases) release();
      }
    },
  };
}

/**
 * Initial network order in delay lines. Smith illustrates a 16-line network.
 * Here 16 leaves separate Hadamard entry and exit rows through seven channels
 * even with the constant entry row omitted. Double until all channels fit.
 */
const MINIMUM_DELAY_LINES: number = 16;

/**
 * Dimensionless delay-length span ratio (`4:1`, geometrically spaced from
 * `0.5 * free` to `2 * free` around the room's mean free path `free = 4V / (cS)`
 * in samples): covers one octave below to one octave above the mean reflection
 * interval before pairwise-coprime rounding so modes distribute smoothly across
 * all rooms whose mean free path exceeds ~1 ms (~0.35 m).
 */
const DELAY_SPAN_RATIO: number = 4;

/** Sign `(-1)^popcount(row)` connecting `mix` outputs to Hadamard rows. */
function rowSign(row: number): number {
  let sign: number = 1;
  for (let bits: number = row; bits !== 0; bits &= bits - 1) sign = -sign;
  return sign;
}

/** In-place Walsh-Hadamard transform over one period of the entry rows. */
function transformEntries(values: Float64Array): void {
  const length: number = values.length;
  for (let half: number = 1; half < length; half *= 2)
    for (let start: number = 0; start < length; start += 2 * half)
      for (let i: number = start; i < start + half; ++i) {
        const a: number = values[i]!;
        const b: number = values[i + half]!;
        values[i] = a + b;
        values[i + half] = a - b;
      }
}

/**
 * Smith's recursive two-port rotation changes path phases without
 * changing the energy of any junction.
 *
 * @reference [Smith, "Choice of Lossless Feedback Matrix"](https://dsprelated.com/freebooks/pasp/FDN_Reverberation.html)
 */
function mix(state: Float64Array, invSqrt: number): void {
  const count: number = state.length;
  for (let half: number = 1; half < count; half *= 2)
    for (let start: number = 0; start < count; start += 2 * half)
      for (let i: number = start; i < start + half; ++i) {
        const a: number = state[i]!;
        const b: number = state[i + half]!;
        state[i] = a + b;
        state[i + half] = b - a;
      }
  for (let i: number = 0; i < count; ++i) state[i] = state[i]! * invSqrt;
}

function divisor(a: number, b: number): number {
  let left: number = a;
  let right: number = b;
  while (right !== 0) {
    const remainder: number = left % right;
    left = right;
    right = remainder;
  }
  return left;
}
