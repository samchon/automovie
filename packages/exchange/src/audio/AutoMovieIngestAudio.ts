import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionLineReceipt,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import type { IPreparedDialogueAudio } from "../internal/speech/IPreparedDialogueAudio";
import { admitDialogueReceipt } from "../internal/speech/admitDialogueReceipt";
import { admitPreparedDialogueReceipt } from "../internal/speech/admitPreparedDialogueReceipt";
import { admitRecordedLine } from "../internal/speech/admitRecordedLine";
import { prepareDialogueAudio } from "../internal/speech/prepareDialogueAudio";
import { prepareDialogueReceiptJson } from "../internal/speech/prepareDialogueReceiptJson";
import { admitWaveMetadata } from "../internal/wave/admitWaveMetadata";
import { decodeWaveAudio } from "../internal/wave/decodeWaveAudio";
import { decodeWaveSound } from "../internal/wave/decodeWaveSound";
import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";

/**
 * Decodes production audio and holds the receipts of spoken lines to it.
 *
 * Where a file, a request or a receipt contradicts itself or another, the sound is still
 * decoded and the findings of the result name each place.
 */
export namespace AutoMovieIngestAudio {
  /**
   * Describes the metadata `decodeAsset` reports.
   *
   * Both rates must be positive safe integers in Hz. Legacy headers of one or two
   * channels use default speakers, while extensible headers report their channel mask
   * and SubFormat GUID.
   *
   * @param sourceRate Source samples per second.
   * @param channels Source channel count.
   * @param header Format-envelope spelling.
   * @param encoding Sample encoding.
   * @param outputRate Requested mono output samples per second.
   * @param layout The channel mask of an extensible header and the weights of the mix.
   * @returns Fresh metadata records, or `null` when a rate is unsupported or the source
   *   byte rate exceeds RIFF's unsigned 32-bit field. Without weights every layout
   *   becomes the mean of its channels.
   */
  export function describeWaveMetadata(
    sourceRate: number,
    channels: IAutoMovieProductionWaveSourceFormat["channels"],
    header: IAutoMovieProductionWaveSourceFormat["header"],
    encoding: IAutoMovieProductionWaveSourceFormat["encoding"],
    outputRate: number,
    layout: IWaveLayout = {},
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
      layout,
    );
  }

  /** What a header with a mask says of its channels, and how they become mono. */
  export interface IWaveLayout extends Pick<
    IAutoMovieDecodedProductionAudioAsset.IProps,
    "matrix"
  > {
    /**
     * Channel mask of an extensible header. Omit it for the front center of one
     * channel, the front left and right of two, and none for more.
     *
     * @type uint
     */
    readonly mask?: number;
  }

  /**
   * Decodes a complete WAVE file of any channel count to owned samples.
   *
   * Reads whole numbers of up to 32 bits and floats of 32 or 64 bits from RIFF, RF64
   * and BW64 files. The channels stay apart unless `matrix` mixes them.
   *
   * @throws On a file without a WAVE header, format or data, on samples stored in
   *   another way, and on a passed `maxBytes`.
   */
  export function decodeSound(props: ISoundProps): ISound {
    return decodeWaveSound(props);
  }

  /** A complete WAVE file and what to make of it. */
  export interface ISoundProps {
    /** Label for messages; no file is opened. */
    readonly path: string;

    /** Complete file, borrowed for the decode. */
    readonly bytes: Uint8Array;

    /**
     * Output samples per second. Omit to keep the rate of the file.
     *
     * @type uint
     * @minimum 1
     */
    readonly sampleRate?: number;

    /**
     * Weight of each file channel in each output, one row per output. `[[0.5, 0.5]]` is
     * the mean of two channels. A missing weight is 0. Omit to keep every channel as it
     * is.
     *
     * @minItems 1
     */
    readonly matrix?: readonly (readonly number[])[];

    /** Greatest size of the samples in memory, in bytes. Omit for no limit. */
    readonly maxBytes?: number;
  }

  /** Decoded sound with its channels apart. */
  export interface ISound {
    /** What the file declares. */
    readonly format: IWaveFormat;

    /** Samples of each channel in the file. */
    readonly frames: number;

    /** Length of the file in seconds. */
    readonly durationSeconds: number;

    /** Samples per second of `channels`. */
    readonly sampleRate: number;

    /** The weights that made `channels`; null when they are the file's own. */
    readonly matrix: readonly (readonly number[])[] | null;

    /** Samples of each output, owned by the caller. Whole numbers lie in [-1, 1). */
    readonly channels: Float32Array[];

    /**
     * Where the file contradicts itself or the request, and what was read. Absent if
     * nowhere.
     */
    readonly findings?: IAutoMovieGltfInspection.IFinding[];
  }

  /** The declaration of a WAVE file, with what was read where it contradicts itself. */
  export interface IWaveFormat {
    /** Outer form. RF64 and BW64 hold sizes past 32 bits. */
    readonly container: "RIFF" | "RF64" | "BW64";

    /** Whether the header states a channel mask and valid bits. */
    readonly header: IAutoMovieProductionWaveSourceFormat["header"];

    /** How a sample is stored. */
    readonly encoding: {
      readonly type: "integer" | "float";

      /** Bits that a sample occupies. */
      readonly containerBits: number;

      /** Bits that carry the sample, the upper ones of the container. */
      readonly validBits: number;
    };

    /** Samples per second. */
    readonly sampleRate: number;

    /** Number of channels. */
    readonly channels: number;

    /** Declared channel mask; null when the header has none. */
    readonly mask: number | null;

    /** Speaker of each channel, such as "front-left"; null when none is declared. */
    readonly speakers: readonly (string | null)[];

    /** Declared SubFormat GUID; null when the header has none. */
    readonly subFormatGuid: string | null;
  }

  /**
   * Decodes a complete WAVE asset to owned mono samples.
   *
   * Reads the formats of {@link decodeSound}. One channel is kept and the front left
   * and right are averaged. Any other layout asks for `matrix`, one row of weights, and
   * is averaged with a finding without it. Resampling rounds the frame count at the
   * requested rate and keeps the original source duration.
   *
   * @param props Source bytes, a diagnostic path and the required output rate.
   * @returns Mono samples and the measured source and conversion properties.
   * @throws On a file without a WAVE header, format or data, and on samples stored in
   *   another way.
   */
  export function decodeAsset(
    props: IAutoMovieDecodedProductionAudioAsset.IProps,
  ): IAsset {
    return decodeWaveAudio(props);
  }

  /** A mono sound with the facts of its file. */
  export interface IAsset extends IAutoMovieDecodedProductionAudioAsset {
    /**
     * Where the file contradicts itself or the request, and what was read. Absent if
     * nowhere.
     */
    findings?: IAutoMovieGltfInspection.IFinding[];
  }

  /**
   * Reads the recording of a line, spoken by a person or a program, and compares its
   * receipt with the line and the bytes of its sound file.
   *
   * The receipt is an `IAutoMovieProductionLineReceipt` in JSON. The sound is returned
   * whatever the receipt says. The returned receipt holds the measured rate, length and
   * digest, and a phoneme outside the sound is cut or left out.
   *
   * @throws As {@link decodeSound} does.
   */
  export function admitRecording(props: IRecordingProps): IRecording {
    return admitRecordedLine(props);
  }

  /** A line, the sound that should hold it, and the receipt that says so. */
  export interface IRecordingProps extends Pick<
    ISoundProps,
    "sampleRate" | "matrix" | "maxBytes"
  > {
    /** The line of the screenplay. */
    readonly line: { readonly id: string; readonly text: string };

    /** Label of the sound for messages. */
    readonly soundPath: string;

    /** Complete WAVE file. */
    readonly sound: Uint8Array;

    /** Label of the receipt for messages. */
    readonly receiptPath: string;

    /** UTF-8 JSON of the receipt. */
    readonly receipt: Uint8Array;
  }

  /** The recording of a line. */
  export interface IRecording {
    /** The receipt with the measured rate, length and digest. */
    readonly receipt: IAutoMovieProductionLineReceipt;

    /** Id of the line. */
    readonly line: string;

    /** Spoken text. */
    readonly text: string;

    /** Phonemes on the file's sample clock, in order; null when none are known. */
    readonly phonemeChunks: readonly IAutoMovieProductionPhonemeChunk[] | null;

    /** Who or what spoke, as the receipt states it; null when it says nothing. */
    readonly origin: IAutoMovieProductionLineReceipt.IOrigin | null;

    /** The decoded sound, which has the findings of its file. */
    readonly sound: ISound;

    /**
     * What the receipt lacks or states otherwise than the line and the sound. Absent if
     * nothing.
     */
    readonly findings?: IAutoMovieGltfInspection.IFinding[];
  }

  /**
   * Reads the sound of a generated line and compares its version 7 speech receipt with
   * the line and the WAVE bytes.
   *
   * The receipt speaks of mono IEEE float at its own rate. The sound is returned
   * whatever the receipt says. The returned receipt holds the measured rate, length and
   * digest, and what it lacks is blank. Phoneme intervals are ordered inside the sound
   * and retain source sample indices after audio resampling.
   *
   * @param props Line identity, resident receipt and audio bytes, and output
   *   rate.
   * @returns The receipt and owned mono samples.
   * @throws As {@link decodeAsset} does.
   */
  export function admitReceipt(
    props: IAutoMovieAdmitProductionTtsReceipt.IProps,
  ): IAdmission {
    return admitDialogueReceipt(props);
  }

  /** Decoded mono WAVE audio and digests reusable across shared line/cue reads. */
  export type IPreparedAudio = IPreparedDialogueAudio;

  /**
   * Decode a WAVE recording once and precompute its raw/float digests and
   * target-rate mono samples for reuse across lines and cues sharing the file.
   */
  export function prepareAudio(props: {
    readonly path: string;
    readonly bytes: Uint8Array;
    readonly sampleRate: number;
  }): IPreparedAudio {
    return prepareDialogueAudio(props);
  }

  /** Parse a UTF-8 receipt JSON buffer once for shared multi-line validation. */
  export function prepareReceiptJson(bytes: Uint8Array): {
    readonly record: Record<string, unknown> | null;
    readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
  } {
    return prepareDialogueReceiptJson(bytes);
  }

  /** Validate one dialogue line against an already-decoded {@link IPreparedAudio}. */
  export function admitPreparedReceipt(props: {
    readonly line: IAutoMovieAdmitProductionTtsReceipt.IProps["line"];
    readonly prepared: IPreparedAudio;
    readonly receipt?: Uint8Array;
    readonly parsedReceipt?: {
      readonly record: Record<string, unknown> | null;
      readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
    };
  }): IAdmission {
    return admitPreparedDialogueReceipt(props);
  }

  /** The sound of a generated line with its receipt. */
  export interface IAdmission extends IAutoMovieAdmitProductionTtsReceipt.IResult {
    /** The decoded line, which has the findings of its file. */
    audio: IAsset;

    /**
     * What the receipt lacks or states otherwise than the line and the sound. Absent if
     * nothing.
     */
    findings?: IAutoMovieGltfInspection.IFinding[];
  }
}
