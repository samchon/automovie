import type {
  IAutoMovieDecodedProductionAudioAsset,
} from "@automovie/interface";

import { GLTF_LITTLE_ENDIAN } from "../delivery/gltf/GLTF_LITTLE_ENDIAN";
import { formatCount } from "../text/formatCount";
import type { IChunk } from "./IChunk";
import { MONO_MASK } from "./MONO_MASK";
import { STEREO_MASK } from "./STEREO_MASK";
import { SUBFORMAT_TAIL } from "./SUBFORMAT_TAIL";
import { SUPPORTED_AUDIO } from "./SUPPORTED_AUDIO";
import { WAVE_FORMAT_EXTENSIBLE } from "./WAVE_FORMAT_EXTENSIBLE";
import { WAVE_FORMAT_FLOAT } from "./WAVE_FORMAT_FLOAT";
import { WAVE_FORMAT_PCM } from "./WAVE_FORMAT_PCM";
import { asciiTag } from "./asciiTag";
import { bitCount } from "./bitCount";
import { describeWaveAudioMetadata } from "./describeWaveAudioMetadata";
import { fail } from "./fail";
import { hex4 } from "./hex4";
import { hex8 } from "./hex8";
import { leadingHex } from "./leadingHex";
import { resampleProductionAudio } from "./resampleProductionAudio";
import { waveGuid } from "./waveGuid";

/**
 * Decode one complete supported RIFF/WAVE file into mono samples at a
 * requested rate.
 *
 * The parser walks the RIFF chunks by id, requires the declared RIFF extent,
 * `nBlockAlign`, and `nAvgBytesPerSec` to agree with the format fields, and
 * refuses a duplicate `fmt ` or `data` chunk, an odd chunk without its pad
 * byte, and terminal bytes too short for a chunk header. An extensible header
 * follows the Microsoft WAVEFORMATEXTENSIBLE contract: "The cbSize member must
 * be at least 22", `wValidBitsPerSample` "can be any value not exceeding the
 * container size", "the channels specified in dwChannelMask must be present in
 * the prescribed order (from least significant bit up)" with
 * SPEAKER_FRONT_LEFT `0x1`, SPEAKER_FRONT_RIGHT `0x2`, and
 * SPEAKER_FRONT_CENTER `0x4`, and "the number of bits set in dwChannelMask
 * should be the same as the number of channels". The SubFormat is admitted
 * only when every byte after its leading 16-bit tag equals the
 * `xxxxxxxx-0000-0010-8000-00aa00389b71` template that Ksmedia.h's
 * `IS_VALID_WAVEFORMATEX_GUID` compares, so a vendor GUID whose low word
 * happens to read as PCM is not decoded as PCM.
 *
 * The supported subset is deliberately narrow: 16-bit PCM in a 16-bit
 * container, 32-bit IEEE float in a 32-bit container, mono front-center, and
 * stereo front-left/front-right. A legal declaration outside it, such as 20
 * valid bits in a 24-bit container or a front-left/front-center pair, is
 * refused as unsupported by field rather than misread as the nearest supported
 * layout. Decoding follows the byte grammar alone; sample values are copied as
 * stored.
 *
 * PCM codes scale by 1/32768, so -32768 reads as exactly -1 and 32767 just
 * under 1. Stereo folds to the mean of its two channels. A source at another
 * rate is converted by band-limited windowed-sinc interpolation with fixed
 * coefficients (`resampleProductionAudio`, after Smith and Gossett, ICASSP
 * 1984) to `round(frames * rate / sourceRate)` samples, which may round to
 * zero for a short source and a low target rate. The low-pass attenuates
 * images when upsampling and aliasing when downsampling.
 *
 * Buffer size follows source frames and the requested rate ratio; this
 * function imposes no product memory budget, so platform allocation errors may
 * propagate outside the refusal format.
 *
 * @param props.path Asset path, used only in refusal messages.
 * @param props.bytes Complete file bytes; they are only read.
 * @param props.sampleRate Output rate in samples per second; a positive safe
 *   integer.
 * @returns The source facts as declared and new mono samples the caller owns.
 * @throws `Audio asset "<path>" [<reason>] <message>` for a refused field,
 *   where the reason names the field, such as `riff-size`, `block-align`, or
 *   `unsupported-wave-layout`.
 * @see https://learn.microsoft.com/en-us/windows/win32/api/mmreg/ns-mmreg-waveformatextensible
 * @see https://learn.microsoft.com/en-us/windows-hardware/drivers/audio/converting-between-format-tags-and-subformat-guids
 */
export function decodeWaveAudio(
  props: IAutoMovieDecodedProductionAudioAsset.IProps,
): IAutoMovieDecodedProductionAudioAsset {
  if (props.sampleRate <= 0)
    fail(
      props.path,
      "decode-rate",
      `cannot be decoded at ${props.sampleRate} Hz: a decode target rate is a positive whole number of samples per second.`,
    );
  const bytes: Uint8Array = props.bytes;
  if (bytes.byteLength < 12)
    fail(
      props.path,
      "riff-header",
      `is ${formatCount(bytes.byteLength, "byte")}, too short to carry a RIFF/WAVE header. ${SUPPORTED_AUDIO}`,
    );
  const view: DataView = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    bytes.byteLength,
  );
  const riff: string = asciiTag(bytes, 0);
  const form: string = asciiTag(bytes, 8);
  if (riff !== "RIFF" || form !== "WAVE")
    fail(
      props.path,
      "riff-form",
      `is not a RIFF/WAVE container: it begins "${riff}" (${leadingHex(bytes)}) and declares form "${form}". ${SUPPORTED_AUDIO}`,
    );
  const declaredRiffBytes: number = view.getUint32(4, true) + 8;
  if (declaredRiffBytes !== bytes.byteLength)
    fail(
      props.path,
      "riff-size",
      `declares a RIFF extent of ${declaredRiffBytes} bytes but contains ${bytes.byteLength} bytes.`,
    );

  let cursor: number = 12;
  let format: IChunk | null = null;
  let data: IChunk | null = null;
  while (cursor < bytes.byteLength) {
    if (cursor + 8 > bytes.byteLength)
      fail(
        props.path,
        "chunk-header",
        `has ${formatCount(bytes.byteLength - cursor, "terminal RIFF byte")} that cannot carry a chunk header.`,
      );
    const id: string = asciiTag(bytes, cursor);
    const size: number = view.getUint32(cursor + 4, true);
    const body: number = cursor + 8;
    const paddedEnd: number = body + size + (size % 2);
    if (paddedEnd > bytes.byteLength)
      fail(
        props.path,
        "chunk-extent",
        `is a truncated RIFF/WAVE container: its "${id}" chunk declares ${formatCount(size, "byte")}${size % 2 === 0 ? "" : " and a pad byte"}, but the file ends ${formatCount(bytes.byteLength - body, "byte")} after the chunk header.`,
      );
    if (id === "fmt ") {
      if (format !== null)
        fail(
          props.path,
          "duplicate-fmt",
          'has more than one RIFF/WAVE "fmt " chunk.',
        );
      format = { offset: body, size };
    } else if (id === "data") {
      if (data !== null)
        fail(
          props.path,
          "duplicate-data",
          'has more than one RIFF/WAVE "data" chunk.',
        );
      data = { offset: body, size };
    }
    cursor = paddedEnd;
  }
  if (format === null)
    return fail(
      props.path,
      "missing-fmt",
      `has no RIFF/WAVE "fmt " chunk. ${SUPPORTED_AUDIO}`,
    );
  if (format.size < 16)
    fail(
      props.path,
      "fmt-size",
      `has a "fmt " chunk of ${formatCount(format.size, "byte")}; a WAVE format chunk is at least 16 bytes.`,
    );

  const declaredTag: number = view.getUint16(format.offset, true);
  const channels: number = view.getUint16(format.offset + 2, true);
  const sourceSampleRate: number = view.getUint32(format.offset + 4, true);
  const averageBytesPerSecond: number = view.getUint32(format.offset + 8, true);
  const blockAlign: number = view.getUint16(format.offset + 12, true);
  const containerBits: number = view.getUint16(format.offset + 14, true);
  const extensible: boolean = declaredTag === WAVE_FORMAT_EXTENSIBLE;
  let sampleTag: number = declaredTag;
  let validBits: number = containerBits;
  let channelMask: number | null = null;
  if (extensible) {
    if (format.size < 18)
      fail(
        props.path,
        "extensible.cbSize",
        `declares an extensible WAVE format in a "fmt " chunk of ${format.size} bytes, which cannot carry cbSize.`,
      );
    const extensionBytes: number = view.getUint16(format.offset + 16, true);
    if (extensionBytes < 22)
      fail(
        props.path,
        "extensible.cbSize",
        `declares extensible cbSize ${extensionBytes}; at least 22 bytes are required.`,
      );
    if (18 + extensionBytes > format.size)
      fail(
        props.path,
        "extensible.truncated",
        `declares ${extensionBytes} extensible bytes but its "fmt " chunk carries only ${format.size - 18}.`,
      );
    validBits = view.getUint16(format.offset + 18, true);
    channelMask = view.getUint32(format.offset + 20, true);
    sampleTag = view.getUint16(format.offset + 24, true);
    const guidBytes: Uint8Array = bytes.subarray(
      format.offset + 24,
      format.offset + 40,
    );
    const subFormatGuid: string = waveGuid(guidBytes);
    if (
      SUBFORMAT_TAIL.some(
        (byte: number, index: number): boolean => guidBytes[index + 2] !== byte,
      )
    )
      fail(
        props.path,
        "unsupported-wave-subformat",
        `carries unsupported extensible SubFormat ${subFormatGuid}. ${SUPPORTED_AUDIO}`,
      );
    if (sampleTag !== WAVE_FORMAT_PCM && sampleTag !== WAVE_FORMAT_FLOAT)
      fail(
        props.path,
        "unsupported-wave-subformat",
        `carries unsupported extensible SubFormat ${subFormatGuid}. ${SUPPORTED_AUDIO}`,
      );
    if (validBits === 0 || validBits > containerBits)
      fail(
        props.path,
        "extensible.valid-bits",
        `declares ${formatCount(validBits, "valid bit")} in a ${containerBits}-bit container.`,
      );
  }

  const float: boolean =
    sampleTag === WAVE_FORMAT_FLOAT && containerBits === 32;
  const pcm: boolean = sampleTag === WAVE_FORMAT_PCM && containerBits === 16;
  if (float === false && pcm === false)
    fail(
      props.path,
      "unsupported-wave-precision",
      `carries WAVE sample format 0x${hex4(sampleTag)} at ${formatCount(containerBits, "bit")} per sample. ${SUPPORTED_AUDIO}`,
    );
  if (validBits !== containerBits)
    fail(
      props.path,
      "unsupported-wave-precision",
      `carries ${formatCount(validBits, "valid bit")} in a ${containerBits}-bit container. ${SUPPORTED_AUDIO}`,
    );
  if (channels !== 1 && channels !== 2)
    fail(
      props.path,
      "unsupported-wave-channels",
      `declares ${channels} channels. ${SUPPORTED_AUDIO}`,
    );
  if (sourceSampleRate === 0)
    fail(
      props.path,
      "sample-rate",
      "declares a sample rate of 0 Hz; a WAV asset states a positive rate.",
    );
  const bytesPerSample: number = containerBits / 8;
  const expectedBlockAlign: number = channels * bytesPerSample;
  if (blockAlign !== expectedBlockAlign)
    fail(
      props.path,
      "block-align",
      `declares nBlockAlign ${blockAlign}, expected ${expectedBlockAlign} for ${formatCount(channels, "channel")} at ${containerBits} bits.`,
    );
  const expectedAverageBytesPerSecond: number = sourceSampleRate * blockAlign;
  if (averageBytesPerSecond !== expectedAverageBytesPerSecond)
    fail(
      props.path,
      "average-bytes-per-second",
      `declares nAvgBytesPerSec ${averageBytesPerSecond}, expected ${expectedAverageBytesPerSecond}.`,
    );

  if (channelMask !== null) {
    if (channelMask === 0)
      fail(
        props.path,
        "unsupported-wave-layout",
        `declares unsupported channel mask ${hex8(channelMask)}. ${SUPPORTED_AUDIO}`,
      );
    const count: number = bitCount(channelMask);
    if (count !== channels)
      fail(
        props.path,
        "wave-channel-mask-count",
        `declares ${formatCount(channels, "channel")} but channel mask ${hex8(channelMask)} names ${count}.`,
      );
    const supportedMask: number = channels === 1 ? MONO_MASK : STEREO_MASK;
    if (channelMask !== supportedMask)
      fail(
        props.path,
        "unsupported-wave-layout",
        `declares unsupported channel mask ${hex8(channelMask)}. ${SUPPORTED_AUDIO}`,
      );
  }
  if (data === null)
    return fail(
      props.path,
      "missing-data",
      `has no RIFF/WAVE "data" chunk. ${SUPPORTED_AUDIO}`,
    );
  if (data.size % blockAlign !== 0)
    fail(
      props.path,
      "data-frame",
      `has a "data" chunk of ${formatCount(data.size, "byte")}, which is not a whole number of ${channels}-channel ${containerBits}-bit sample frames.`,
    );
  const sourceFrames: number = data.size / blockAlign;
  if (sourceFrames === 0)
    fail(
      props.path,
      "empty-data",
      "carries no sample frames; a declared cue asset has to contain the sound it is cued for.",
    );

  const mono: Float32Array = new Float32Array(sourceFrames);
  const byteStart: number = bytes.byteOffset + data.offset;
  const INV_32768: number = 1 / 32_768;
  const INV_65536: number = 1 / 65_536;
  if (float) {
    if (channels === 1) {
      if (GLTF_LITTLE_ENDIAN && (byteStart & 3) === 0) {
        mono.set(new Float32Array(bytes.buffer, byteStart, sourceFrames));
      } else {
        for (let frame: number = 0; frame < sourceFrames; ++frame)
          mono[frame] = view.getFloat32(data.offset + frame * 4, true);
      }
    } else if (GLTF_LITTLE_ENDIAN && (byteStart & 3) === 0) {
      const interleaved: Float32Array = new Float32Array(
        bytes.buffer,
        byteStart,
        sourceFrames * 2,
      );
      let s: number = 0;
      for (let frame: number = 0; frame < sourceFrames; ++frame) {
        mono[frame] = (interleaved[s]! + interleaved[s + 1]!) * 0.5;
        s += 2;
      }
    } else {
      let at: number = data.offset;
      for (let frame: number = 0; frame < sourceFrames; ++frame) {
        mono[frame] = (view.getFloat32(at, true) + view.getFloat32(at + 4, true)) * 0.5;
        at += 8;
      }
    }
  } else if (channels === 1) {
    if (GLTF_LITTLE_ENDIAN && (byteStart & 1) === 0) {
      const pcm: Int16Array = new Int16Array(
        bytes.buffer,
        byteStart,
        sourceFrames,
      );
      for (let frame: number = 0; frame < sourceFrames; ++frame)
        mono[frame] = pcm[frame]! * INV_32768;
    } else {
      let at: number = data.offset;
      for (let frame: number = 0; frame < sourceFrames; ++frame) {
        mono[frame] = view.getInt16(at, true) * INV_32768;
        at += 2;
      }
    }
  } else if (GLTF_LITTLE_ENDIAN && (byteStart & 1) === 0) {
    const pcm: Int16Array = new Int16Array(
      bytes.buffer,
      byteStart,
      sourceFrames * 2,
    );
    let s: number = 0;
    for (let frame: number = 0; frame < sourceFrames; ++frame) {
      mono[frame] = (pcm[s]! + pcm[s + 1]!) * INV_65536;
      s += 2;
    }
  } else {
    let at: number = data.offset;
    for (let frame: number = 0; frame < sourceFrames; ++frame) {
      mono[frame] = (view.getInt16(at, true) + view.getInt16(at + 2, true)) * INV_65536;
      at += 4;
    }
  }
  const resampling: boolean = sourceSampleRate !== props.sampleRate;
  const samples: Float32Array = resampling
    ? resampleProductionAudio(mono, sourceSampleRate, props.sampleRate)
    : mono;
  return {
    sourceSampleRate,
    sourceChannels: channels,
    sourceFrames,
    durationSeconds: sourceFrames / sourceSampleRate,
    ...describeWaveAudioMetadata(
      sourceSampleRate,
      channels,
      extensible ? "wave-format-extensible" : "wave-format-ex",
      float ? "float-f32le" : "pcm-s16le",
      props.sampleRate,
    ),
    samples,
  };
}
