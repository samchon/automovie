import type { IAutoMovieMotionHumanHandVoiced, IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import type { IHumanVoiceTiming as IPrepareHumanHandVoiceTimingHumanVoiceTiming } from "../prepare-human-hand-voice-timing/IHumanVoiceTiming";

export interface IHumanHandVoice {
  result: IAutoMovieMotionHumanHandVoiced;
  prop: IAutoMovieMotionHumanPropReader;
  first: number;
  release: number;
  timing: readonly IPrepareHumanHandVoiceTimingHumanVoiceTiming[];
}
