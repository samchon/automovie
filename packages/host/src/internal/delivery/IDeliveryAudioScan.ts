import type { IAutoMovieLoudnessMeter } from "@automovie/interface";
/** Count decoded PCM sample frames and observe the audible interval. */
export interface IDeliveryAudioScan {
  push(chunk: Buffer): void;
  finish(): IDeliveryAudioScan.IMeasurement;
}
export namespace IDeliveryAudioScan {
  /** Silence intervals end at the first audible frame or at stream end. */
  export interface IMeasurement {
    sampleFrames: number;
    valid: boolean;
    silent: { start: number; end: number | null }[];
    loudness?: Omit<IAutoMovieLoudnessMeter.IMeasurement, "sampleFrames">;
    /** Why a meter was given and the loudness is missing. */
    unmeasured?: string;
  }
}
