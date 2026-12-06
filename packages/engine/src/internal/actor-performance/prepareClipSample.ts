import type {
  IAutoMovieMotion,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import { prepareSampleMotion } from "../keyframes/motionSampling";


/** Replay admission errors when the envelope first contributes to a key. */
export function prepareClipSample(
  clip: IAutoMovieMotion,
): (t: number) => IAutoMovieMotionSample {
  try {
    return prepareSampleMotion(clip);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
