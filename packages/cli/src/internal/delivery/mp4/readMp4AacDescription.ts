import type { IAutoMovieProductionAacDescription } from "@automovie/interface";

import type { IMp4Box } from "./IMp4Box";
import { readMp4Field } from "./readMp4Field";

/**
 * MPEG-4 audio sampling-frequency table, by `samplingFrequencyIndex` (ISO/IEC
 * 14496-3 Table 1.18).
 * ://www.iso.org/standard/76383.html
 * @see https://www.iso.org/standard/76383.html
 */
const AAC_SAMPLE_RATES: readonly number[] = [
  96_000, 88_200, 64_000, 48_000, 44_100, 32_000, 24_000, 22_050, 16_000,
  12_000, 11_025, 8_000, 7_350,
];

/**
 * Read the AudioSpecificConfig inside an `esds` box: the ES descriptor (tag 3),
 * decoder configuration (tag 4), and decoder-specific information (tag 5).
 * The first bits of the decoder-specific information give the audio object
 * type, sampling-frequency index, and channel configuration.
 * ://www.iso.org/standard/85595.html
 * ://www.iso.org/standard/76383.html
 * @see https://www.iso.org/standard/85595.html
 * @see https://www.iso.org/standard/76383.html
 */
export function readMp4AacDescription(
  movie: Buffer,
  esds: IMp4Box,
): IAutoMovieProductionAacDescription {
  let at: number = readMp4Field(esds, 4, 0);
  function descriptor(tag: number): number {
    if (movie[at] !== tag)
      throw new Error(`the esds box lacks descriptor tag ${tag}`);
    at++;

    // The size is written in up to four bytes of seven bits each.
    let size: number = 0;
    for (let k: number = 0; k < 4; k++) {
      const byte: number = movie[at++]!;
      size = (size << 7) | (byte & 0x7f);
      if ((byte & 0x80) === 0) break;
    }
    if (at + size > esds.end) throw new Error("the esds box is short");
    return size;
  }
  descriptor(3);
  const flags: number = movie[at + 2]!;
  at += 3;
  if ((flags & 0x80) !== 0) at += 2;
  if ((flags & 0x40) !== 0) at += 1 + movie[at]!;
  if ((flags & 0x20) !== 0) at += 2;
  descriptor(4);
  at += 13;
  const size: number = descriptor(5);

  // Read the config's leading fields bit by bit, within the descriptor.
  let bit: number = at * 8;
  const end: number = (at + size) * 8;
  function read(count: number): number {
    if (bit + count > end) throw new Error("the AudioSpecificConfig is short");
    let value: number = 0;
    for (let k: number = 0; k < count; k++, bit++)
      value = value * 2 + ((movie[bit >>> 3]! >>> (7 - (bit & 7))) & 1);
    return value;
  }
  let audioObjectType: number = read(5);
  if (audioObjectType === 31) audioObjectType = 32 + read(6);
  const index: number = read(4);
  const sampleRate: number =
    index === 15 ? read(24) : (AAC_SAMPLE_RATES[index] ?? 0);
  const channelCount: number = read(4);
  return { codec: "mp4a", audioObjectType, sampleRate, channelCount };
}
