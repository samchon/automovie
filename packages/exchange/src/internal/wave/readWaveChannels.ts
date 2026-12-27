import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IWaveSource } from "./IWaveSource";

/**
 * Copy each channel of a WAVE file into samples of its own.
 *
 * Whole numbers of `b` bits scale by `2^(1 - b)`, so the lowest code is -1 and
 * the highest just under 1. Eight bits are unsigned around 128 and wider ones
 * are signed. Fewer valid bits fill the upper part of the container, so the same
 * scale holds. Fractions are copied as stored. A sample beyond the 32-bit range
 * becomes 0, and `findings` names its channel and frame.
 *
 * @reference Microsoft, WAVEFORMATEXTENSIBLE, `wValidBitsPerSample`
 */
export function readWaveChannels(
  bytes: Uint8Array,
  source: IWaveSource,
  findings?: IAutoMovieGltfInspection.IFinding[],
): Float32Array[] {
  const { channels, encoding }: IWaveSource["format"] = source.format;
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const width: number = encoding.containerBits / 8;
  const scale: number = AutoMovieGeometryMath.pow(
    2,
    1 - encoding.containerBits,
  );
  const read: (at: number) => number =
    encoding.type === "float"
      ? width === 4
        ? (at: number): number => view.getFloat32(at, true)
        : (at: number): number => view.getFloat64(at, true)
      : width === 1
        ? (at: number): number => (view.getUint8(at) - 128) * scale
        : width === 2
          ? (at: number): number => view.getInt16(at, true) * scale
          : width === 3
            ? (at: number): number =>
                (view.getUint16(at, true) + view.getInt8(at + 2) * 65_536) *
                scale
            : (at: number): number => view.getInt32(at, true) * scale;
  const samples: Float32Array[] = Array.from(
    { length: channels },
    (): Float32Array => new Float32Array(source.frames),
  );
  const lost: number[] = new Array<number>(channels).fill(0);
  const firstLost: number[] = new Array<number>(channels).fill(-1);
  let at: number = source.offset;
  for (let frame: number = 0; frame < source.frames; ++frame)
    for (let ch: number = 0; ch < channels; ++ch) {
      const stored: number = Math.fround(read(at));
      // A 64-bit sample can overflow the 32-bit one.
      if (Math.abs(stored) < Infinity) {
        samples[ch]![frame] = stored;
      } else {
        samples[ch]![frame] = 0;
        if (firstLost[ch] === -1) firstLost[ch] = frame;
        lost[ch] = lost[ch]! + 1;
      }
      at += width;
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
