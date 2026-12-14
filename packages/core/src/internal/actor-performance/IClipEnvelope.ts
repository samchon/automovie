import type { IAutoMovieMotionSample } from "@automovie/interface";

/** A layered clip and the first and last seconds it covers. */
export interface IClipEnvelope {
  skeleton: string;
  start: number;
  end: number;
  sample: (t: number) => IAutoMovieMotionSample;
}
