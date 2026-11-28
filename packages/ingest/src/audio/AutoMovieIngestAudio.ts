import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import { admitProductionTtsReceipt as admitAudioReceipt } from "./internal/admitProductionTtsReceipt";
import { decodeProductionAudioAsset as decodeAudioAsset } from "./internal/decodeProductionAudioAsset";
import { describeWaveAudioMetadata } from "./internal/describeWaveAudioMetadata";

/** Decodes production audio and admits generated speech receipts. */
export namespace AutoMovieIngestAudio {
  /**
   * Describes the canonical source format and conversion `decodeAsset` reports
   * for a supported WAVE declaration.
   *
   * Rates are positive safe integers in Hz. The source rate must also keep the
   * RIFF average byte rate within an unsigned 32-bit field. A legacy header
   * yields the default speakers with no mask or SubFormat GUID, and an
   * extensible header yields its channel mask and full SubFormat GUID.
   *
   * @param sourceRate Source samples per second.
   * @param channels Source channel count.
   * @param header Format-envelope spelling.
   * @param encoding Sample encoding.
   * @param outputRate Requested mono output samples per second.
   * @returns Fresh metadata records, or `null` when a rate is unsupported.
   */
  export function describeWaveMetadata(
    sourceRate: number,
    channels: IAutoMovieProductionWaveSourceFormat["channels"],
    header: IAutoMovieProductionWaveSourceFormat["header"],
    encoding: IAutoMovieProductionWaveSourceFormat["encoding"],
    outputRate: number,
  ): Pick<
    IAutoMovieDecodedProductionAudioAsset,
    "sourceFormat" | "processing"
  > | null {
    if (sourceRate <= 0 || outputRate <= 0) return null;
    // nAvgBytesPerSec must fit the RIFF field even if sampleRate fits by itself.
    const bytesPerFrame: number = channels * (encoding === "pcm-s16le" ? 2 : 4);
    if (sourceRate > 0xffffffff / bytesPerFrame) return null;
    return describeWaveAudioMetadata(
      sourceRate,
      channels,
      header,
      encoding,
      outputRate,
    );
  }

  /**
   * Decodes a complete RIFF/WAVE asset to owned mono samples.
   *
   * Accepts 16-bit PCM or 32-bit IEEE float in mono front-center or stereo
   * front-left/front-right. Stereo channels are averaged. For a different
   * positive integer output rate in Hz, resampling returns `round(sourceFrames
   *
   * - SampleRate / sourceSampleRate)` samples. Source duration remains measured
   *   in seconds at the original rate.
   *
   * @param props Source bytes, a diagnostic path and the required output rate.
   * @returns Mono samples and the measured source and conversion properties.
   * @throws On unsupported or malformed WAVE data or an invalid output rate.
   */
  export function decodeAsset(
    props: IAutoMovieDecodedProductionAudioAsset.IProps,
  ): IAutoMovieDecodedProductionAudioAsset {
    return decodeAudioAsset(props);
  }

  /**
   * Admits a version 7 speech receipt against a line and its WAVE bytes.
   *
   * The matching audio must be mono IEEE float at the receipt's original rate.
   * Admission checks the line, frame count, PCM digest, request digest and
   * ordered phoneme intervals before resampling. The returned audio uses the
   * requested positive integer rate in Hz. Receipt intervals retain source
   * sample indices.
   *
   * @param props Line identity, resident receipt and audio bytes, and output
   *   rate.
   * @returns The parsed receipt and owned mono samples.
   * @throws On invalid receipt, line or audio data, mismatched identities, or
   *   an invalid output rate.
   */
  export function admitReceipt(
    props: IAutoMovieAdmitProductionTtsReceipt.IProps,
  ): IAutoMovieAdmitProductionTtsReceipt.IResult {
    return admitAudioReceipt(props);
  }
}
