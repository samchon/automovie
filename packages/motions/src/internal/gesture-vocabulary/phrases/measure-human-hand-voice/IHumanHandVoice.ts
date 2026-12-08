import type {
  IAutoMovieMotionHumanHandVoiced,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import type { IHumanVoiceTiming as IPrepareHumanHandVoiceTimingHumanVoiceTiming } from "../prepare-human-hand-voice-timing/IHumanVoiceTiming";

/** A measured hand voicing with its instrument and timings. */
export interface IHumanHandVoice {
  result: IAutoMovieMotionHumanHandVoiced;
  prop: IAutoMovieMotionHumanPropReader;
  first: number;
  release: number;
  timing: readonly IPrepareHumanHandVoiceTimingHumanVoiceTiming[];
}
