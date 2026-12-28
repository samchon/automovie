import type { IAutoMovieLoudnessMeter } from "@automovie/interface";

/** Silence intervals end at the first audible frame or at stream end. */
export interface IDeliveryAudioMeasurement {
  sampleFrames: number;
  valid: boolean;
  silent: { start: number; end: number | null }[];
  loudness?: Omit<IAutoMovieLoudnessMeter.IMeasurement, "sampleFrames">;
  /** Why a meter was given and the loudness is missing. */
  unmeasured?: string;
}
