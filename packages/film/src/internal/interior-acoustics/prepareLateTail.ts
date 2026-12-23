import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

/** Delay lines, a power of two for the fast Hadamard transform. */
const LINES: number = 16;
/**
 * Mean time between two reflections over the reverberation time, for a room
 * whose surfaces absorb a fifth of the energy: Eyring's equation gives
 * `−ln(1 − 0.2) / ln(10⁶)`. The room itself is unknown here, and a hall with a
 * long reverberation is larger than a bathroom with a short one.
 */
const FREE_TIME: number = -Math.log(0.8) / Math.log(1e6);

/**
 * Prepare the late reverberation of one room and one sample clock.
 *
 * Sixteen delays feed each other through a matrix that keeps the energy, and
 * each loses 60 dB in one reverberation time: Jot and Chaigne, "Digital Delay
 * Networks for Designing Artificial Reverberators", 90th AES Convention, 1991,
 * paper 3030. The lengths share no divisor, so that the echoes grow dense
 * without a common period. Channels enter and leave with orthogonal signs. The
 * energy of the whole tail is the energy of its source.
 */
export function prepareLateTail(
  reverberationSeconds: number,
  sampleRate: number,
  channels: number,
): ILateTail {
  const free: number = FREE_TIME * reverberationSeconds * sampleRate;
  const lengths: number[] = [];
  const losses: number[] = [];
  for (let i: number = 0; i < LINES; ++i) {
    // From half to twice the mean, in equal ratios.
    const wanted: number = Math.round(free * AutoMovieGeometryBinary64Operations.powBinary64(4, i / (LINES - 1) - 0.5));
    let length: number = Math.max(wanted, (lengths[i - 1] ?? 0) + 1);
    while (lengths.some((other): boolean => divisor(other, length) > 1)) ++length;
    lengths.push(length);
    losses.push(AutoMovieGeometryBinary64Operations.powBinary64(10, -3 * length / (sampleRate * reverberationSeconds)));
  }
  const frames: number = Math.ceil(reverberationSeconds * sampleRate) + lengths[0]!;
  const entries: readonly Float64Array[] = Array.from({ length: channels }, (_, c): Float64Array => signs(1 + c));
  const exits: readonly Float64Array[] = Array.from({ length: channels }, (_, c): Float64Array => signs(LINES / 2 + c));
  for (const [c, entry] of entries.entries()) {
    const impulse: Float32Array = new Float32Array(channels);
    impulse[c] = 1;
    const response: Float32Array = new Float32Array((frames + 1) * channels);
    run(impulse, 0, 0, response, 1);
    let energy: number = 0;
    for (const sample of response) energy += sample * sample;
    for (let i: number = 0; i < LINES; ++i) entry[i] = entry[i]! / Math.sqrt(energy);
  }
  return { frames, add: run };

  function run(
    samples: Float32Array<ArrayBufferLike>, first: number, last: number, output: Float32Array<ArrayBufferLike>, gain: number,
  ): void {
    const lines: readonly Float64Array[] = lengths.map((length): Float64Array => new Float64Array(length));
    const places: Int32Array = new Int32Array(LINES);
    const state: Float64Array = new Float64Array(LINES);
    const end: number = Math.min(last + frames, output.length / channels - 1);
    for (let frame: number = first; frame <= end; ++frame) {
      for (let i: number = 0; i < LINES; ++i) state[i] = lines[i]![places[i]!]! * losses[i]!;
      for (let c: number = 0; c < channels; ++c) {
        const exit: Float64Array = exits[c]!;
        let sum: number = 0;
        for (let i: number = 0; i < LINES; ++i) sum += exit[i]! * state[i]!;
        output[frame * channels + c] = output[frame * channels + c]! + sum * gain;
      }
      mix(state);
      if (frame <= last)
        for (let c: number = 0; c < channels; ++c) {
          const sample: number = samples[frame * channels + c]!;
          const entry: Float64Array = entries[c]!;
          for (let i: number = 0; i < LINES; ++i) state[i] = state[i]! + entry[i]! * sample;
        }
      for (let i: number = 0; i < LINES; ++i) {
        const place: number = places[i]!;
        lines[i]![place] = state[i]!;
        places[i] = place + 1 === lengths[i] ? 0 : place + 1;
      }
    }
  }
}

export interface ILateTail {
  /** Length after the last source frame, where the level is 60 dB down. */
  readonly frames: number;

  /**
   * Add the tail of the interleaved source frames `first` to `last` to
   * `output`, as far as it reaches. A gain of 1 keeps the source's energy.
   */
  add(
    samples: Float32Array<ArrayBufferLike>, first: number, last: number, output: Float32Array<ArrayBufferLike>, gain: number,
  ): void;
}

/** A row of the Hadamard matrix. */
function signs(row: number): Float64Array {
  return Float64Array.from({ length: LINES }, (_, i): number => {
    let sign: number = 1;
    for (let bits: number = row & i; bits; bits &= bits - 1) sign = -sign;
    return sign;
  });
}

/** Multiply by the Hadamard matrix over its norm, in place. */
function mix(state: Float64Array): void {
  for (let half: number = 1; half < LINES; half *= 2)
    for (let start: number = 0; start < LINES; start += 2 * half)
      for (let i: number = start; i < start + half; ++i) {
        const a: number = state[i]!;
        const b: number = state[i + half]!;
        state[i] = a + b;
        state[i + half] = a - b;
      }
  for (let i: number = 0; i < LINES; ++i) state[i] = state[i]! / Math.sqrt(LINES);
}

function divisor(a: number, b: number): number {
  return b ? divisor(b, a % b) : a;
}
