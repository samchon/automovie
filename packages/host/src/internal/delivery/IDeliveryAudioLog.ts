import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";
import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";
import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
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
  /** Sample rate and interleaved channel count. */
  export interface IFormat {
    sampleRate: number;
    channels: number;
  }
}
