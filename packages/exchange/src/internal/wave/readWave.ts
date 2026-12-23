import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { formatCount } from "../text/formatCount";
import type { IChunk } from "./IChunk";
import type { IWaveSource } from "./IWaveSource";
import { SUBFORMAT_TAIL } from "./SUBFORMAT_TAIL";
import { SUPPORTED_AUDIO } from "./SUPPORTED_AUDIO";
import { WAVE_FORMAT_EXTENSIBLE } from "./WAVE_FORMAT_EXTENSIBLE";
import { WAVE_FORMAT_FLOAT } from "./WAVE_FORMAT_FLOAT";
import { WAVE_FORMAT_PCM } from "./WAVE_FORMAT_PCM";
import { asciiTag } from "./asciiTag";
import { fail } from "./fail";
import { hex4 } from "./hex4";
import { leadingHex } from "./leadingHex";
import { nameWaveSpeakers } from "./nameWaveSpeakers";
import { waveGuid } from "./waveGuid";

/**
 * Read what a complete WAVE file declares and find its samples.
 *
 * The parser walks the chunks by id, requires the declared extent,
 * `nBlockAlign` and `nAvgBytesPerSec` to agree with the format fields, and
 * refuses a duplicate `fmt ` or `data` chunk, an odd chunk without its pad
 * byte, and terminal bytes too short for a chunk header. An extensible header
 * follows the Microsoft WAVEFORMATEXTENSIBLE contract: "The cbSize member must
 * be at least 22" and `wValidBitsPerSample` "can be any value not exceeding the
 * container size". Its SubFormat is admitted only when every byte after its
 * leading 16-bit tag equals the `xxxxxxxx-0000-0010-8000-00aa00389b71` template
 * that Ksmedia.h's `IS_VALID_WAVEFORMATEX_GUID` compares, so a vendor GUID whose
 * low word happens to read as PCM is not decoded as PCM.
 *
 * An RF64 or BW64 file states sizes past 32 bits in its `ds64` chunk and writes
 * `0xFFFFFFFF` in their place.
 *
 * @reference EBU Tech 3306, "RF64: An extended File Format for Audio"
 * @reference ITU-R BS.2088, "Long-form file format", the same chunk in BW64
 * @see https://learn.microsoft.com/en-us/windows/win32/api/mmreg/ns-mmreg-waveformatextensible
 * @see https://learn.microsoft.com/en-us/windows-hardware/drivers/audio/converting-between-format-tags-and-subformat-guids
 * @throws `Audio asset "<path>" [<reason>] <message>` for a refused field.
 */
export function readWave(path: string, bytes: Uint8Array): IWaveSource {
  const refuse = (reason: string, message: string): never =>
    fail(path, reason, message);
  if (bytes.byteLength < 12)
    refuse(
      "riff-header",
      `is ${formatCount(bytes.byteLength, "byte")}, too short to carry a RIFF/WAVE header. ${SUPPORTED_AUDIO}`,
    );
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const container: string = asciiTag(bytes, 0);
  const form: string = asciiTag(bytes, 8);
  if (
    (container !== "RIFF" && container !== "RF64" && container !== "BW64") ||
    form !== "WAVE"
  )
    return refuse(
      "riff-form",
      `is not a RIFF/WAVE container: it begins "${container}" (${leadingHex(bytes)}) and declares form "${form}". ${SUPPORTED_AUDIO}`,
    );
  const long: Map<string, number> =
    container === "RIFF" ? new Map() : readLongSizes();
  const extent: number = sizeOf(container, 4) + 8;
  if (extent !== bytes.byteLength)
    refuse(
      "riff-size",
      `declares a RIFF extent of ${extent} bytes but contains ${bytes.byteLength} bytes.`,
    );

  let cursor: number = 12;
  let format: IChunk | null = null;
  let data: IChunk | null = null;
  while (cursor < bytes.byteLength) {
    if (cursor + 8 > bytes.byteLength)
      refuse(
        "chunk-header",
        `has ${formatCount(bytes.byteLength - cursor, "terminal RIFF byte")} that cannot carry a chunk header.`,
      );
    const id: string = asciiTag(bytes, cursor);
    const size: number = sizeOf(id, cursor + 4);
    const offset: number = cursor + 8;
    const paddedEnd: number = offset + size + (size % 2);
    if (paddedEnd > bytes.byteLength)
      refuse(
        "chunk-extent",
        `is a truncated RIFF/WAVE container: its "${id}" chunk declares ${formatCount(size, "byte")}${size % 2 === 0 ? "" : " and a pad byte"}, but the file ends ${formatCount(bytes.byteLength - offset, "byte")} after the chunk header.`,
      );
    if (id === "fmt ") {
      if (format !== null)
        refuse("duplicate-fmt", 'has more than one RIFF/WAVE "fmt " chunk.');
      format = { offset, size };
    } else if (id === "data") {
      if (data !== null)
        refuse("duplicate-data", 'has more than one RIFF/WAVE "data" chunk.');
      data = { offset, size };
    }
    cursor = paddedEnd;
  }
  if (format === null)
    return refuse(
      "missing-fmt",
      `has no RIFF/WAVE "fmt " chunk. ${SUPPORTED_AUDIO}`,
    );
  if (format.size < 16)
    refuse(
      "fmt-size",
      `has a "fmt " chunk of ${formatCount(format.size, "byte")}; a WAVE format chunk is at least 16 bytes.`,
    );

  const declaredTag: number = view.getUint16(format.offset, true);
  const channels: number = view.getUint16(format.offset + 2, true);
  const sampleRate: number = view.getUint32(format.offset + 4, true);
  const averageBytes: number = view.getUint32(format.offset + 8, true);
  const blockAlign: number = view.getUint16(format.offset + 12, true);
  const declaredBits: number = view.getUint16(format.offset + 14, true);
  const extensible: boolean = declaredTag === WAVE_FORMAT_EXTENSIBLE;
  const { tag, validBits, mask, subFormatGuid }: IExtension = extensible
    ? readExtension(format)
    : { tag: declaredTag, validBits: declaredBits, mask: null, subFormatGuid: null };
  // A legacy header may state 12 bits, which fill the upper part of two bytes.
  const containerBits: number = extensible
    ? declaredBits
    : Math.ceil(declaredBits / 8) * 8;
  const integer: boolean =
    tag === WAVE_FORMAT_PCM &&
    containerBits % 8 === 0 &&
    containerBits >= 8 &&
    containerBits <= 32;
  const float: boolean =
    tag === WAVE_FORMAT_FLOAT &&
    (containerBits === 32 || containerBits === 64) &&
    validBits === containerBits;
  if (!integer && !float)
    refuse(
      "unsupported-wave-precision",
      `carries WAVE sample format 0x${hex4(tag)} at ${formatCount(validBits, "bit")} in a ${containerBits}-bit container. ${SUPPORTED_AUDIO}`,
    );
  if (channels === 0)
    refuse("wave-channels", "declares no channels.");
  if (sampleRate === 0)
    refuse(
      "sample-rate",
      "declares a sample rate of 0 Hz; a WAV asset states a positive rate.",
    );
  const expectedAlign: number = (channels * containerBits) / 8;
  if (blockAlign !== expectedAlign)
    refuse(
      "block-align",
      `declares nBlockAlign ${blockAlign}, expected ${expectedAlign} for ${formatCount(channels, "channel")} at ${containerBits} bits.`,
    );
  if (averageBytes !== sampleRate * blockAlign)
    refuse(
      "average-bytes-per-second",
      `declares nAvgBytesPerSec ${averageBytes}, expected ${sampleRate * blockAlign}.`,
    );
  if (data === null)
    return refuse(
      "missing-data",
      `has no RIFF/WAVE "data" chunk. ${SUPPORTED_AUDIO}`,
    );
  if (data.size % blockAlign !== 0)
    refuse(
      "data-frame",
      `has a "data" chunk of ${formatCount(data.size, "byte")}, which is not a whole number of ${channels}-channel ${containerBits}-bit sample frames.`,
    );
  if (data.size === 0)
    refuse(
      "empty-data",
      "carries no sample frames; a declared cue asset has to contain the sound it is cued for.",
    );
  const declared: AutoMovieIngestAudio.IWaveFormat = {
    container,
    header: extensible ? "wave-format-extensible" : "wave-format-ex",
    encoding: {
      type: float ? "float" : "integer",
      containerBits,
      validBits,
    },
    sampleRate,
    channels,
    mask,
    speakers: nameWaveSpeakers(channels, mask),
    subFormatGuid,
  };
  return {
    format: declared,
    offset: data.offset,
    frames: data.size / blockAlign,
  };

  /** A 32-bit size, or the long one that stands for it. */
  function sizeOf(id: string, at: number): number {
    const size: number = view.getUint32(at, true);
    if (size !== 0xffffffff || container === "RIFF") return size;
    return (
      long.get(id) ??
      refuse(
        "ds64",
        `leaves the size of "${id}" to its "ds64" chunk, which does not state it.`,
      )
    );
  }

  /** The sizes past 32 bits, by the id of their chunk. */
  function readLongSizes(): Map<string, number> {
    if (bytes.byteLength < 48 || asciiTag(bytes, 12) !== "ds64")
      return refuse(
        "ds64",
        `is ${container}, but no "ds64" chunk with its sizes follows the header.`,
      );
    const end: number = 20 + view.getUint32(16, true);
    const entries: number = view.getUint32(44, true);
    if (end > bytes.byteLength || 48 + entries * 12 > end)
      refuse("ds64", 'has a truncated "ds64" chunk.');
    const sizes: Map<string, number> = new Map([
      [container, Number(view.getBigUint64(20, true))],
      ["data", Number(view.getBigUint64(28, true))],
    ]);
    for (let entry: number = 0; entry < entries; ++entry)
      sizes.set(
        asciiTag(bytes, 48 + entry * 12),
        Number(view.getBigUint64(52 + entry * 12, true)),
      );
    return sizes;
  }

  /** The fields that an extensible header adds. */
  function readExtension(chunk: IChunk): IExtension {
    if (chunk.size < 18)
      refuse(
        "extensible.cbSize",
        `declares an extensible WAVE format in a "fmt " chunk of ${chunk.size} bytes, which cannot carry cbSize.`,
      );
    const extensionBytes: number = view.getUint16(chunk.offset + 16, true);
    if (extensionBytes < 22)
      refuse(
        "extensible.cbSize",
        `declares extensible cbSize ${extensionBytes}; at least 22 bytes are required.`,
      );
    if (18 + extensionBytes > chunk.size)
      refuse(
        "extensible.truncated",
        `declares ${extensionBytes} extensible bytes but its "fmt " chunk carries only ${chunk.size - 18}.`,
      );
    const tag: number = view.getUint16(chunk.offset + 24, true);
    const guid: Uint8Array = bytes.subarray(
      chunk.offset + 24,
      chunk.offset + 40,
    );
    const known: boolean =
      (tag === WAVE_FORMAT_PCM || tag === WAVE_FORMAT_FLOAT) &&
      SUBFORMAT_TAIL.every(
        (byte: number, index: number): boolean => guid[index + 2] === byte,
      );
    if (!known)
      refuse(
        "unsupported-wave-subformat",
        `carries unsupported extensible SubFormat ${waveGuid(guid)}. ${SUPPORTED_AUDIO}`,
      );
    const validBits: number = view.getUint16(chunk.offset + 18, true);
    const bits: number = view.getUint16(chunk.offset + 14, true);
    if (validBits === 0 || validBits > bits)
      refuse(
        "extensible.valid-bits",
        `declares ${formatCount(validBits, "valid bit")} in a ${bits}-bit container.`,
      );
    return {
      tag,
      validBits,
      mask: view.getUint32(chunk.offset + 20, true),
      subFormatGuid: waveGuid(guid),
    };
  }
}

/** What the header says of the samples beyond their count and rate. */
interface IExtension {
  readonly tag: number;
  readonly validBits: number;
  readonly mask: number | null;
  readonly subFormatGuid: string | null;
}
