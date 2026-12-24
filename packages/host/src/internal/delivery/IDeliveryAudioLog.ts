import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";
/** Reconcile FFmpeg's frame log with the decoded PCM stream. */
export interface IDeliveryAudioLog {
  push(line: string): void;
  format(): IDeliveryAudioLog.IFormat | undefined;
  finish(
    index: number,
    pcm: IDeliveryAudioScan.IMeasurement,
    presented: IDeliveryAudioTiming | undefined,
  ): IAutoMovieDeliveryContentAudit.IStream;
}
export namespace IDeliveryAudioLog {
  /** Sample rate, interleaved channel count and FFmpeg's description of the layout. */
  export interface IFormat {
    sampleRate: number;
    channels: number;
    layout: string;
  }
}
