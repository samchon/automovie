import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IWaveSource } from "./IWaveSource";

/** Whether the host stores multi-byte typed arrays in little-endian byte order. */
const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * Copy each channel of a WAVE file into samples of its own.
 *
 * Whole numbers of `b` bits scale by `2^(1 - b)`, so the lowest code is -1 and
 * the highest just under 1. Eight bits are unsigned around 128 and wider ones
 * are signed. Fewer valid bits fill the upper part of the container, so the same
 * scale holds. Fractions are copied as stored. A sample beyond the 32-bit range
 * becomes 0, and `findings` names its channel and frame.
 *
 * Integer PCM samples are mathematically bounded in `[-1, 1]` and never overflow
 * binary32, so they use specialized aligned typed-array or direct-byte loops
 * without per-sample range checks.
 *
 * @reference Microsoft, WAVEFORMATEXTENSIBLE, `wValidBitsPerSample`
 */
export function readWaveChannels(
  bytes: Uint8Array,
  source: IWaveSource,
  findings?: IAutoMovieGltfInspection.IFinding[],
): Float32Array[] {
  const { channels, encoding }: IWaveSource["format"] = source.format;
  const frames: number = source.frames;
  const samples: Float32Array[] = Array.from(
    { length: channels },
    (): Float32Array => new Float32Array(frames),
  );
  if (frames === 0) return samples;

  const width: number = encoding.containerBits / 8;
  const start: number = source.offset;
  const total: number = frames * channels;

  if (encoding.type !== "float") {
    const scale: number = AutoMovieGeometryMath.pow(
      2,
      1 - encoding.containerBits,
    );
    if (width === 1) {
      decodePcm8(bytes, start, frames, channels, scale, samples);
    } else if (width === 2) {
      const byteStart: number = bytes.byteOffset + start;
      if (IS_LITTLE_ENDIAN && byteStart % 2 === 0) {
        const src: Int16Array = new Int16Array(bytes.buffer, byteStart, total);
        decodeScaledTyped(src, frames, channels, scale, samples);
      } else {
        decodePcm16Unaligned(bytes, start, frames, channels, scale, samples);
      }
    } else if (width === 3) {
      decodePcm24(bytes, start, frames, channels, scale, samples);
    } else {
      const byteStart: number = bytes.byteOffset + start;
      if (IS_LITTLE_ENDIAN && byteStart % 4 === 0) {
        const src: Int32Array = new Int32Array(bytes.buffer, byteStart, total);
        decodeScaledTyped(src, frames, channels, scale, samples);
      } else {
        decodePcm32Unaligned(bytes, start, frames, channels, scale, samples);
      }
    }
    return samples;
  }

  const lost: number[] = new Array<number>(channels).fill(0);
  const firstLost: number[] = new Array<number>(channels).fill(-1);
  const byteStart: number = bytes.byteOffset + start;
  if (width === 4) {
    if (IS_LITTLE_ENDIAN && byteStart % 4 === 0) {
      const src: Float32Array = new Float32Array(
        bytes.buffer,
        byteStart,
        total,
      );
      decodeFloat32Aligned(src, frames, channels, samples, lost, firstLost);
    } else {
      decodeFloat32Unaligned(
        bytes,
        start,
        frames,
        channels,
        samples,
        lost,
        firstLost,
      );
    }
  } else if (IS_LITTLE_ENDIAN && byteStart % 8 === 0) {
    const src: Float64Array = new Float64Array(bytes.buffer, byteStart, total);
    decodeFloat64Aligned(src, frames, channels, samples, lost, firstLost);
  } else {
    decodeFloat64Unaligned(
      bytes,
      start,
      frames,
      channels,
      samples,
      lost,
      firstLost,
    );
  }

  if (findings !== undefined) {
    for (let ch: number = 0; ch < channels; ++ch) {
      const count: number = lost[ch]!;
      if (count > 0)
        findings.push({
          path: `data.channel[${ch}].frame[${firstLost[ch]!}]`,
          reason: `${count} sample(s) from this frame on exceed the 32-bit range and were replaced with 0.`,
        });
    }
  }
  return samples;
}

function decodePcm8(
  bytes: Uint8Array,
  start: number,
  frames: number,
  channels: number,
  scale: number,
  samples: readonly Float32Array[],
): void {
  if (channels === 1) {
    const c0: Float32Array = samples[0]!;
    for (let f: number = 0, at: number = start; f < frames; ++f, ++at)
      c0[f] = (bytes[at]! - 128) * scale;
    return;
  }
  if (channels === 2) {
    const c0: Float32Array = samples[0]!;
    const c1: Float32Array = samples[1]!;
    for (let f: number = 0, at: number = start; f < frames; ++f, at += 2) {
      c0[f] = (bytes[at]! - 128) * scale;
      c1[f] = (bytes[at + 1]! - 128) * scale;
    }
    return;
  }
  let at: number = start;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, ++at)
      samples[ch]![f] = (bytes[at]! - 128) * scale;
}

function decodeScaledTyped(
  src: Int16Array | Int32Array,
  frames: number,
  channels: number,
  scale: number,
  samples: readonly Float32Array[],
): void {
  if (channels === 1) {
    const c0: Float32Array = samples[0]!;
    for (let f: number = 0; f < frames; ++f) c0[f] = src[f]! * scale;
    return;
  }
  if (channels === 2) {
    const c0: Float32Array = samples[0]!;
    const c1: Float32Array = samples[1]!;
    for (let f: number = 0, i: number = 0; f < frames; ++f, i += 2) {
      c0[f] = src[i]! * scale;
      c1[f] = src[i + 1]! * scale;
    }
    return;
  }
  let i: number = 0;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, ++i)
      samples[ch]![f] = src[i]! * scale;
}

function decodePcm16Unaligned(
  bytes: Uint8Array,
  start: number,
  frames: number,
  channels: number,
  scale: number,
  samples: readonly Float32Array[],
): void {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let at: number = start;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, at += 2)
      samples[ch]![f] = view.getInt16(at, true) * scale;
}

function decodePcm24(
  bytes: Uint8Array,
  start: number,
  frames: number,
  channels: number,
  scale: number,
  samples: readonly Float32Array[],
): void {
  if (channels === 1) {
    const c0: Float32Array = samples[0]!;
    for (let f: number = 0, at: number = start; f < frames; ++f, at += 3) {
      const code: number =
        bytes[at]! | (bytes[at + 1]! << 8) | ((bytes[at + 2]! << 24) >> 16);
      c0[f] = code * scale;
    }
    return;
  }
  if (channels === 2) {
    const c0: Float32Array = samples[0]!;
    const c1: Float32Array = samples[1]!;
    for (let f: number = 0, at: number = start; f < frames; ++f, at += 6) {
      const code0: number =
        bytes[at]! | (bytes[at + 1]! << 8) | ((bytes[at + 2]! << 24) >> 16);
      const code1: number =
        bytes[at + 3]! |
        (bytes[at + 4]! << 8) |
        ((bytes[at + 5]! << 24) >> 16);
      c0[f] = code0 * scale;
      c1[f] = code1 * scale;
    }
    return;
  }
  let at: number = start;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, at += 3) {
      const code: number =
        bytes[at]! | (bytes[at + 1]! << 8) | ((bytes[at + 2]! << 24) >> 16);
      samples[ch]![f] = code * scale;
    }
}

function decodePcm32Unaligned(
  bytes: Uint8Array,
  start: number,
  frames: number,
  channels: number,
  scale: number,
  samples: readonly Float32Array[],
): void {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let at: number = start;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, at += 4)
      samples[ch]![f] = view.getInt32(at, true) * scale;
}

function decodeFloat32Aligned(
  src: Float32Array,
  frames: number,
  channels: number,
  samples: readonly Float32Array[],
  lost: number[],
  firstLost: number[],
): void {
  let i: number = 0;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, ++i) {
      const stored: number = src[i]!;
      // External float32 WAVE data can carry non-finite values.
      if (Math.abs(stored) < Infinity) {
        samples[ch]![f] = stored;
      } else {
        samples[ch]![f] = 0;
        if (firstLost[ch] === -1) firstLost[ch] = f;
        lost[ch] = lost[ch]! + 1;
      }
    }
}

function decodeFloat32Unaligned(
  bytes: Uint8Array,
  start: number,
  frames: number,
  channels: number,
  samples: readonly Float32Array[],
  lost: number[],
  firstLost: number[],
): void {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let at: number = start;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, at += 4) {
      const stored: number = view.getFloat32(at, true);
      // External float32 WAVE data can carry non-finite values.
      if (Math.abs(stored) < Infinity) {
        samples[ch]![f] = stored;
      } else {
        samples[ch]![f] = 0;
        if (firstLost[ch] === -1) firstLost[ch] = f;
        lost[ch] = lost[ch]! + 1;
      }
    }
}

function decodeFloat64Aligned(
  src: Float64Array,
  frames: number,
  channels: number,
  samples: readonly Float32Array[],
  lost: number[],
  firstLost: number[],
): void {
  let i: number = 0;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, ++i) {
      const stored: number = Math.fround(src[i]!);
      // A 64-bit sample can overflow the 32-bit one.
      if (Math.abs(stored) < Infinity) {
        samples[ch]![f] = stored;
      } else {
        samples[ch]![f] = 0;
        if (firstLost[ch] === -1) firstLost[ch] = f;
        lost[ch] = lost[ch]! + 1;
      }
    }
}

function decodeFloat64Unaligned(
  bytes: Uint8Array,
  start: number,
  frames: number,
  channels: number,
  samples: readonly Float32Array[],
  lost: number[],
  firstLost: number[],
): void {
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  let at: number = start;
  for (let f: number = 0; f < frames; ++f)
    for (let ch: number = 0; ch < channels; ++ch, at += 8) {
      const stored: number = Math.fround(view.getFloat64(at, true));
      // A 64-bit sample can overflow the 32-bit one.
      if (Math.abs(stored) < Infinity) {
        samples[ch]![f] = stored;
      } else {
        samples[ch]![f] = 0;
        if (firstLost[ch] === -1) firstLost[ch] = f;
        lost[ch] = lost[ch]! + 1;
      }
    }
}
