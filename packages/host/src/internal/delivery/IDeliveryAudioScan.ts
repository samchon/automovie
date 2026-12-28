import type { IDeliveryAudioMeasurement } from "./IDeliveryAudioMeasurement";

/** Count decoded PCM sample frames and observe the audible interval. */
export interface IDeliveryAudioScan {
  push(chunk: Buffer): void;
  finish(): IDeliveryAudioMeasurement;
}
