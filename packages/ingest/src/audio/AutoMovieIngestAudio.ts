import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import { admitDialogueReceipt } from "../internal/speech/admitDialogueReceipt";
import { admitWaveMetadata } from "../internal/wave/admitWaveMetadata";
import { decodeWaveAudio } from "../internal/wave/decodeWaveAudio";

/** Decodes production audio and admits generated speech receipts. */
export namespace AutoMovieIngestAudio {
  /**
   * Describes the metadata `decodeAsset` reports.
   *
   * Both rates must be positive safe integers in Hz. Legacy headers use
   * default speakers, while extensible headers report their channel mask and
   * SubFormat GUID.
   *
   * @param sourceRate Source samples per second.
   * @param channels Source channel count.
   * @param header Format-envelope spelling.
   * @param encoding Sample encoding.
   * @param outputRate Requested mono output samples per second.
   * @returns Fresh metadata records, or `null` when a rate is unsupported or
   *   the source byte rate exceeds RIFF's unsigned 32-bit field.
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
    return admitWaveMetadata(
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
   * Accepts 16-bit PCM or 32-bit IEEE float in front-center mono or front-left
   * and front-right stereo. Averages stereo channels. Resampling rounds the
   * frame count at the requested rate and keeps the original source duration.
   *
   * @param props Source bytes, a diagnostic path and the required output rate.
   * @returns Mono samples and the measured source and conversion properties.
   * @throws On unsupported or malformed WAVE data or an invalid output rate.
   */
  export function decodeAsset(
    props: IAutoMovieDecodedProductionAudioAsset.IProps,
  ): IAutoMovieDecodedProductionAudioAsset {
    return decodeWaveAudio(props);
  }

  /**
   * Admits a version 7 speech receipt against a line and its WAVE bytes.
   *
   * Audio must be mono IEEE float at the receipt's rate. Phoneme intervals must
   * be ordered and retain source sample indices after audio resampling.
   *
   * @param props Line identity, resident receipt and audio bytes, and output
   *   rate.
   * @returns The parsed receipt and owned mono samples.
   * @throws On invalid input or a mismatch in line, frame count or digest.
   */
  export function admitReceipt(
    props: IAutoMovieAdmitProductionTtsReceipt.IProps,
  ): IAutoMovieAdmitProductionTtsReceipt.IResult {
    return admitDialogueReceipt(props);
  }
}
