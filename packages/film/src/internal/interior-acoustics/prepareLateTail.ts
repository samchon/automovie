import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieProductionAcousticResponse } from "@automovie/interface";

import type { ILateTail } from "./ILateTail";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Minimum feedback-delay-network order (16 delay lines, unit: count, doubled to
 * the next power of two >= `2 * (channels + 1)`): meets Jot & Chaigne's and
 * Smith's 8-16-line floor for dense modal overlap without metallic ringing
 * while supplying orthogonal Hadamard entry and exit rows up to 7.1 surround
 * across rooms from small booths (~0.35 m mean free path) to concert halls.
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

/**
 * Prepare the late reverberation of one room and one sample clock.
 *
 * Sixteen delays or more feed each other through a matrix that keeps the energy, and
 * each loses 60 dB in one reverberation time. The lengths share no divisor, so
 * that the echoes grow dense without a common period. Channels enter and leave
 * with orthogonal signs.
 *
 * A filter of one pole in each delay gives low tones the time of the first band
 * and tones at the centre of the last band the time of that one. What lies
 * between follows the filter.
 *
 * The energy of the tail is that of its source, reckoned as if every delay held
 * the same share. A band that sounds longer holds more by itself.
 *
 * @reference [Jot and Chaigne, "Digital Delay Networks for Designing Artificial Reverberators"](https://www.aes.org/e-lib/browse.cfm?elib=5663):
 *   the network and its filters.
 * @reference [Smith, "Physical Audio Signal Processing"](https://ccrma.stanford.edu/~jos/pasp/Feedback_Delay_Networks_FDN.html):
 *   16-line Hadamard FDN order and mutually prime delay lengths spanning the mean free path.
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
): ILateTail {
  const free: number = freeSeconds * sampleRate;
  // A power of two for the fast Hadamard transform, whose rows give each
  // channel its own signs at both ends.
  let count: number = MINIMUM_DELAY_LINES;
  while (count < 2 * (channels + 1)) count *= 2;
  const invSqrt: number = 1 / Math.sqrt(count);
  const lengths: Int32Array = new Int32Array(count);
  for (let i: number = 0; i < count; ++i) {
    // From half to twice the mean, in equal ratios.
    const wanted: number = Math.round(
      free * powBinary64(DELAY_SPAN_RATIO, i / (count - 1) - 0.5),
    );
    let length: number = Math.max(wanted, (i > 0 ? lengths[i - 1]! : 0) + 1);
    let coprime: boolean = false;
    while (!coprime) {
      coprime = true;
      for (let j: number = 0; j < i; ++j) {
        if (divisor(lengths[j]!, length) > 1) {
          ++length;
          coprime = false;
          break;
        }
      }
    }
    lengths[i] = length;
  }
  /** What one pass through a delay leaves of a tone that sounds for some seconds. */
  function left(length: number, seconds: number): number {
    return powBinary64(10, (-3 * length) / (sampleRate * seconds));
  }
  const low: number = bands?.[0]?.reverberationTimeSeconds ?? reverberationSeconds;
  const { hz = 0, reverberationTimeSeconds: high = low } = bands?.at(-1) ?? {};
  const cosBand: number = AutoMovieGeometryMath.cos(
    (2 * Math.PI * Math.min(hz, sampleRate / 2)) / sampleRate,
  );
  const poles: Float64Array = new Float64Array(count);
  const gains: Float64Array = new Float64Array(count);
  let kept: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const length: number = lengths[i]!;
    const lowLeft: number = left(length, low);
    const pole: number = poleOf(lowLeft, left(length, high), cosBand);
    poles[i] = pole;
    gains[i] = lowLeft * (1 - pole);
    const revLeft: number = left(length, reverberationSeconds);
    kept += revLeft * revLeft;
  }
  const frames: number = Math.ceil(Math.max(low, high) * sampleRate) + lengths[0]!;

  // An impulse gives each delay the energy `e`, and each takes the mean of what
  // leaves them all: `P = sum(g²) (e + P / count)`. Every channel hears `P`.
  const entry: number = Math.sqrt((1 - kept / count) / (kept * channels));
  const entries: readonly Float64Array[] = Array.from({ length: channels }, (_, c): Float64Array =>
    signs(count, 1 + c).map((sign): number => sign * entry));
  const exits: readonly Float64Array[] = Array.from({ length: channels }, (_, c): Float64Array => signs(count, count / 2 + c));
  return {
    frames,
    add: (samples, first, last, output, gain): void => {
      const lines: Float64Array[] = new Array<Float64Array>(count);
      for (let i: number = 0; i < count; ++i)
        lines[i] = new Float64Array(lengths[i]!);
      const places: Int32Array = new Int32Array(count);
      const passed: Float64Array = new Float64Array(count);
      const state: Float64Array = new Float64Array(count);
      const end: number = Math.min(last + frames, output.length / channels - 1);
      for (let frame: number = first; frame <= end; ++frame) {
        for (let i: number = 0; i < count; ++i) {
          const filtered: number =
            lines[i]![places[i]!]! * gains[i]! + passed[i]! * poles[i]!;
          passed[i] = filtered;
          state[i] = filtered;
        }
        for (let c: number = 0; c < channels; ++c) {
          const exit: Float64Array = exits[c]!;
          let sum: number = 0;
          for (let i: number = 0; i < count; ++i) sum += exit[i]! * state[i]!;
          const at: number = frame * channels + c;
          output[at] = output[at]! + sum * gain;
        }
        mix(state, invSqrt);
        if (frame <= last)
          for (let c: number = 0; c < channels; ++c) {
            const sample: number = samples[frame * channels + c]!;
            const signed: Float64Array = entries[c]!;
            for (let i: number = 0; i < count; ++i)
              state[i] = state[i]! + signed[i]! * sample;
          }
        for (let i: number = 0; i < count; ++i) {
          const place: number = places[i]!;
          lines[i]![place] = state[i]!;
          const nextPlace: number = place + 1;
          places[i] = nextPlace === lengths[i]! ? 0 : nextPlace;
        }
      }
    },
  };
}

/**
 * Pole of the filter `y = low (1 - p) x + p y` that leaves `high` of the tone
 * whose angle for each sample has this cosine.
 *
 * Where high tones outlast the low ones, the highest tone of all is held to twice
 * the time of the low ones, so that the network never grows louder.
 */
function poleOf(low: number, high: number, cosine: number): number {
  if (high === low) return 0;
  const square: number = (high / low) ** 2;
  const half: number = (1 - square * cosine) / (1 - square);
  const root: number = Math.sqrt(Math.max(0, half * half - 1));
  if (square < 1) return half - root;
  const most: number = 1 / Math.sqrt(low);
  const limit: number = (1 - most) / (1 + most);
  return half < -1 ? Math.max(limit, half + root) : limit;
}

/** A row of the Hadamard matrix. */
function signs(count: number, row: number): Float64Array {
  return Float64Array.from({ length: count }, (_, i): number => {
    let sign: number = 1;
    for (let bits: number = row & i; bits; bits &= bits - 1) sign = -sign;
    return sign;
  });
}

/** Multiply by the Hadamard matrix over its norm, in place. */
function mix(state: Float64Array, invSqrt: number): void {
  const count: number = state.length;
  for (let half: number = 1; half < count; half *= 2)
    for (let start: number = 0; start < count; start += 2 * half)
      for (let i: number = start; i < start + half; ++i) {
        const a: number = state[i]!;
        const b: number = state[i + half]!;
        state[i] = a + b;
        state[i + half] = a - b;
      }
  for (let i: number = 0; i < count; ++i)
    state[i] = state[i]! * invSqrt;
}

function divisor(a: number, b: number): number {
  return b ? divisor(b, a % b) : a;
}
