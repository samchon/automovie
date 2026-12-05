import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import { admitWaveMetadata } from "../internal/wave/admitWaveMetadata";
import { decodeWaveAudio } from "../internal/wave/decodeWaveAudio";
import { admitDialogueReceipt } from "../internal/speech/admitDialogueReceipt";

/** Decodes production audio and admits generated speech receipts. */
export namespace AutoMovieIngestAudio {
  /**
   * Describes the metadata `decodeAsset` reports.
   *
   * Both rates must be positive safe integers in Hz. Returns `null` if a rate
   * is unsupported or the source byte rate exceeds RIFF's unsigned 32-bit field.
   * Legacy headers use default speakers, while extensible headers report their
   * channel mask and SubFormat GUID.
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
    return admitWaveMetadata(sourceRate, channels, header, encoding, outputRate);
  }

  /**
   * Decodes a complete RIFF/WAVE asset to owned mono samples.
   *
   * Accepts 16-bit PCM or 32-bit IEEE float in front-center mono or front-left
   * and front-right stereo. Averages stereo channels. Resampling rounds the
   * frame count at the requested rate and keeps the original source duration.
   *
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
   * @throws On invalid input or a mismatch in line, frame count or digest.
   */
  export function admitReceipt(
    props: IAutoMovieAdmitProductionTtsReceipt.IProps,
  ): IAutoMovieAdmitProductionTtsReceipt.IResult {
    return admitDialogueReceipt(props);
  }
}
