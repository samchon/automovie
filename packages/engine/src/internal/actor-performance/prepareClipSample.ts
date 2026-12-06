import type {
  IAutoMovieMotion,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

/** Replay admission errors when the envelope first contributes to a key. */
export function prepareClipSample(
  clip: IAutoMovieMotion,
): (t: number) => IAutoMovieMotionSample {
  try {
    return AutoMovieEngineMotionSampling.prepareSampleMotion(clip);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
