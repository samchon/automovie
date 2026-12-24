import type { IAutoMovieDecodedProductionAudioAsset } from "../delivery/IAutoMovieDecodedProductionAudioAsset";
import type { IAutoMovieProductionTtsReceipt } from "./IAutoMovieProductionTtsReceipt";

/** Inputs and result of holding one generated line's receipt to its line and bytes. */
export namespace IAutoMovieAdmitProductionTtsReceipt {
  /**
   * One line, its WAVE bytes and its receipt bytes, all borrowed for the call.
   *
   * `AutoMovieIngestAudio.admitReceipt` returns the sound whatever the receipt says.
   * A finding names each field of the receipt that differs from the line, from the
   * sound or from its own request. A phoneme chunk is cut to the free part of the
   * sound, or left out where none remains. Only a WAVE file that cannot be read
   * throws.
   */
  export interface IProps {
    /** The line the receipt must belong to. */
    line: IPropsLine;

    /** Path of the WAVE file, used only in messages. */
    pcmPath: string;

    /** Complete WAVE file bytes. */
    pcm: Uint8Array;

    /** Path of the receipt, used only in messages. */
    receiptPath: string;

    /** Complete receipt bytes, UTF-8 JSON. */
    receipt: Uint8Array;

    /**
     * Output rate in samples per second, such as the mixer's 48 000. The rate of the
     * file stands for one that is no positive whole number, with a finding.
     *
     * @type int64
     * @minimum 1
     * @maximum 9007199254740991
     */
    sampleRate: number;
  }

  /** The line object of {@link IProps}. */
  export interface IPropsLine {
    /** Line id, to which the receipt's `line` is held. */
    id: string;

    /** Line text, to which the receipt's `text` is held. */
    text: string;
  }

  /** The receipt as it was read, and its line decoded at the requested rate. */
  export interface IResult {
    /** The receipt with the measured counts and digest. A field that cannot be read is blank. */
    receipt: IAutoMovieProductionTtsReceipt;

    /** The line decoded from its bytes and converted to the requested rate. */
    audio: IAutoMovieDecodedProductionAudioAsset;
  }
}
