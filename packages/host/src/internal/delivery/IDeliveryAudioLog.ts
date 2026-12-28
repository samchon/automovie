import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryAudioFormat } from "./IDeliveryAudioFormat";
import type { IDeliveryAudioMeasurement } from "./IDeliveryAudioMeasurement";
import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";

/** Reconcile FFmpeg's frame log with the decoded PCM stream. */
export interface IDeliveryAudioLog {
  push(line: string): void;
  format(): IDeliveryAudioFormat | undefined;
  finish(
    index: number,
    pcm: IDeliveryAudioMeasurement,
    presented: IDeliveryAudioTiming | undefined,
  ): IAutoMovieDeliveryContentAudit.IStream;
}
