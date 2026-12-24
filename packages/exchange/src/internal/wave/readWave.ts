import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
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
 * The parser walks the chunks by id and takes the first `fmt ` and `data` chunk.
 * Channels, bits and rate decide how the samples are read. A declared extent,
 * `nBlockAlign` or `nAvgBytesPerSec` that contradicts them, a chunk that the file cuts
 * off and an incomplete last frame are findings, and the whole frames that are present
 * are read. An extensible header follows the Microsoft WAVEFORMATEXTENSIBLE contract:
 * "The cbSize member must be at least 22" and `wValidBitsPerSample` "can be any value
 * not exceeding the container size". Its SubFormat is admitted only when every byte
 * after its leading 16-bit tag equals the `xxxxxxxx-0000-0010-8000-00aa00389b71`
 * template that Ksmedia.h's `IS_VALID_WAVEFORMATEX_GUID` compares, so a vendor GUID
 * whose low word happens to read as PCM is not decoded as PCM.
 *
 * An RF64 or BW64 file states sizes past 32 bits in its `ds64` chunk and writes
 * `0xFFFFFFFF` in their place.
 *
 * @reference EBU Tech 3306, "RF64: An extended File Format for Audio"
 * @reference ITU-R BS.2088, "Long-form file format", the same chunk in BW64
 * @see https://learn.microsoft.com/en-us/windows/win32/api/mmreg/ns-mmreg-waveformatextensible
 * @see https://learn.microsoft.com/en-us/windows-hardware/drivers/audio/converting-between-format-tags-and-subformat-guids
 * @throws `Audio asset "<path>" [<reason>] <message>` for a file that is no WAVE file,
 *   has no format or data, or stores its samples in an unknown way.
 */
export function readWave(path: string, bytes: Uint8Array): IWaveSource {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  function tell(field: string, reason: string): void {
    findings.push({ path: field, reason });
  }
  function refuse(reason: string, message: string): never {
    return fail(path, reason, message);
  }
  const length: number = bytes.byteLength;
  if (length < 12)
    return refuse(
      "riff-header",
      `is ${formatCount(length, "byte")}, too short to carry a RIFF/WAVE header. ${SUPPORTED_AUDIO}`,
    );
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, length);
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
    container === "RIFF" ? new Map() : readLongSizes(container);
  const extent: number = sizeOf(container, 4) + 8;
  if (extent !== length)
    tell(
      "riff-size",
      `The file declares ${extent} bytes but has ${length}. The present ones were read.`,
    );

  let cursor: number = 12;
  let format: IChunk | null = null;
  let data: IChunk | null = null;
  // Bytes behind a complete sound and the declared extent are no chunks.
  while (
    cursor < length &&
    (format === null || data === null || cursor < extent)
  ) {
    if (cursor + 8 > length) {
      tell(
        "chunk-header",
        `The file ends with ${formatCount(length - cursor, "byte")}, too few for the header of a chunk.`,
      );
      break;
    }
    const id: string = asciiTag(bytes, cursor);
    const declared: number = sizeOf(id, cursor + 4);
    const offset: number = cursor + 8;
    const size: number = Math.min(declared, length - offset);
    if (size < declared)
      tell(
        "chunk-extent",
        `The "${id}" chunk declares ${formatCount(declared, "byte")}, but the file ends ${formatCount(size, "byte")} after its header. The present part was read.`,
      );
    else if (size % 2 === 1 && offset + size === length)
      tell("chunk-extent", `The "${id}" chunk lacks its pad byte.`);
    if (id === "fmt ") {
      if (format === null) format = { offset, size };
      else tell("duplicate-fmt", 'A second "fmt " chunk was ignored.');
    } else if (id === "data") {
      if (data === null) data = { offset, size };
      else tell("duplicate-data", 'A second "data" chunk was ignored.');
    }
    cursor = offset + size + (size % 2);
  }
  if (format === null)
    return refuse(
      "missing-fmt",
      `has no RIFF/WAVE "fmt " chunk. ${SUPPORTED_AUDIO}`,
    );
  if (format.size < 16)
    return refuse(
      "fmt-size",
      `has a "fmt " chunk of ${formatCount(format.size, "byte")}; a WAVE format chunk is at least 16 bytes.`,
    );
  if (data === null)
    return refuse(
      "missing-data",
      `has no RIFF/WAVE "data" chunk. ${SUPPORTED_AUDIO}`,
    );

  const declaredTag: number = view.getUint16(format.offset, true);
  const channels: number = view.getUint16(format.offset + 2, true);
  const declaredRate: number = view.getUint32(format.offset + 4, true);
  const averageBytes: number = view.getUint32(format.offset + 8, true);
  const blockAlign: number = view.getUint16(format.offset + 12, true);
  const declaredBits: number = view.getUint16(format.offset + 14, true);
  const extensible: boolean = declaredTag === WAVE_FORMAT_EXTENSIBLE;
  const extension: IExtension = extensible
    ? readExtension(format)
    : {
        tag: declaredTag,
        validBits: declaredBits,
        mask: null,
        subFormatGuid: null,
      };
  const { tag, mask, subFormatGuid }: IExtension = extension;
  // A legacy header may state 12 bits, which fill the upper part of two bytes.
  const containerBits: number = Math.ceil(declaredBits / 8) * 8;
  const float: boolean =
    tag === WAVE_FORMAT_FLOAT && (containerBits === 32 || containerBits === 64);
  const integer: boolean =
    tag === WAVE_FORMAT_PCM && containerBits >= 8 && containerBits <= 32;
  if (!integer && !float)
    return refuse(
      "unsupported-wave-precision",
      `carries WAVE sample format 0x${hex4(tag)} in a ${containerBits}-bit container. ${SUPPORTED_AUDIO}`,
    );
  if (channels === 0) return refuse("wave-channels", "declares no channels.");
  if (extensible && declaredBits !== containerBits)
    tell(
      "bits-per-sample",
      `The header states ${declaredBits} bits for a container, which takes whole bytes. ${containerBits} were read.`,
    );
  let { validBits }: IExtension = extension;
  if (
    validBits === 0 ||
    validBits > containerBits ||
    (float && validBits !== containerBits)
  ) {
    tell(
      extensible ? "extensible.valid-bits" : "bits-per-sample",
      `The header states ${formatCount(validBits, "valid bit")} for ${float ? "a float" : "whole numbers"} in ${containerBits} bits. All of them were read.`,
    );
    validBits = containerBits;
  }
  const frameBytes: number = (channels * containerBits) / 8;
  if (blockAlign !== frameBytes)
    tell(
      "block-align",
      `The header states nBlockAlign ${blockAlign}, but ${formatCount(channels, "channel")} of ${containerBits} bits take ${frameBytes} bytes, which were read.`,
    );
  let sampleRate: number = declaredRate;
  if (declaredRate === 0) {
    sampleRate = Math.round(averageBytes / frameBytes);
    if (sampleRate === 0)
      return refuse(
        "sample-rate",
        "declares a sample rate of 0 Hz and no bytes per second that would give one.",
      );
    tell(
      "sample-rate",
      `The header states 0 Hz. Its ${averageBytes} bytes per second give ${sampleRate} Hz, which was taken.`,
    );
  } else if (averageBytes !== sampleRate * frameBytes)
    tell(
      "average-bytes-per-second",
      `The header states ${averageBytes} bytes per second, but its rate gives ${sampleRate * frameBytes}. The rate was taken.`,
    );
  const frames: number = Math.floor(data.size / frameBytes);
  if (data.size === 0) tell("empty-data", "The file carries no sound.");
  else if (data.size % frameBytes !== 0)
    tell(
      "data-frame",
      `The last ${formatCount(data.size % frameBytes, "byte")} of the "data" chunk are no whole frame and were not read.`,
    );
  return {
    format: {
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
    },
    offset: data.offset,
    frames,
    findings,
  };

  /** A 32-bit size, or the long one that stands for it. */
  function sizeOf(id: string, at: number): number {
    const size: number = view.getUint32(at, true);
    if (size !== 0xffffffff || container === "RIFF") return size;
    const stated: number | undefined = long.get(id);
    if (stated !== undefined) return stated;
    tell(
      "ds64",
      `The size of "${id}" is left to the "ds64" chunk, which does not state it. It was taken up to the end of the file.`,
    );
    return length - at - 4;
  }

  /** The sizes past 32 bits, by the id of their chunk. */
  function readLongSizes(outer: string): Map<string, number> {
    const sizes: Map<string, number> = new Map();
    if (length < 36 || asciiTag(bytes, 12) !== "ds64") {
      tell(
        "ds64",
        `The file is ${outer}, but no "ds64" chunk with its sizes follows the header.`,
      );
      return sizes;
    }
    sizes.set(outer, Number(view.getBigUint64(20, true)));
    sizes.set("data", Number(view.getBigUint64(28, true)));
    const end: number = Math.min(length, 20 + view.getUint32(16, true));
    const entries: number = end < 48 ? 0 : view.getUint32(44, true);
    for (let entry: number = 0; entry < entries; ++entry) {
      const at: number = 48 + entry * 12;
      if (at + 12 > end) {
        tell("ds64", `The "ds64" chunk ends before its size ${entry}.`);
        break;
      }
      sizes.set(asciiTag(bytes, at), Number(view.getBigUint64(at + 4, true)));
    }
    return sizes;
  }

  /** The fields that an extensible header adds. */
  function readExtension(chunk: IChunk): IExtension {
    if (chunk.size < 40)
      return refuse(
        "extensible.truncated",
        `declares an extensible WAVE format in a "fmt " chunk of ${chunk.size} bytes, which cannot carry its SubFormat.`,
      );
    const extensionBytes: number = view.getUint16(chunk.offset + 16, true);
    if (extensionBytes < 22 || 18 + extensionBytes > chunk.size)
      tell(
        "extensible.cbSize",
        `The header states an extension of ${formatCount(extensionBytes, "byte")}, but its chunk carries ${chunk.size - 18}. The 22 of the format were read.`,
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
      return refuse(
        "unsupported-wave-subformat",
        `carries unsupported extensible SubFormat ${waveGuid(guid)}. ${SUPPORTED_AUDIO}`,
      );
    return {
      tag,
      validBits: view.getUint16(chunk.offset + 18, true),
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
