import type { IWaveSource } from "./IWaveSource";

/**
 * Copy each channel of a WAVE file into samples of its own.
 *
 * Whole numbers of `b` bits scale by `2^(1 - b)`, so the lowest code is -1 and
 * the highest just under 1. Eight bits are unsigned around 128 and wider ones
 * are signed. Fewer valid bits fill the upper part of the container, so the same
 * scale holds. Fractions are copied as stored.
 *
 * @reference Microsoft, WAVEFORMATEXTENSIBLE, `wValidBitsPerSample`
 */
export function readWaveChannels(
  bytes: Uint8Array,
  source: IWaveSource,
): Float32Array[] {
  const { channels, encoding }: IWaveSource["format"] = source.format;
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const width: number = encoding.containerBits / 8;
  const scale: number = 2 ** (1 - encoding.containerBits);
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
  let at: number = source.offset;
  for (let frame: number = 0; frame < source.frames; ++frame)
    for (const channel of samples) {
      channel[frame] = read(at);
      at += width;
    }
  return samples;
}
