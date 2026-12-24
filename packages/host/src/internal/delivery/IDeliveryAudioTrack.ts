import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";

/** An audio track's timing and what the container states about it. */
export interface IDeliveryAudioTrack extends IDeliveryAudioTiming {
  /** The name of the track, when the file has one. */
  readonly role?: string;

  /** The ISO 639-2 language of the track, when the file names one. */
  readonly language?: string;
}
