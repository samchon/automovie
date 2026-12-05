import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IKeyTiming as IPrepareHumanHandVoiceTimingKeyTiming } from "./IKeyTiming";
import type { IFretTiming as IPrepareHumanHandVoiceTimingFretTiming } from "./IFretTiming";

export type Note = IAutoMovieMotionHumanHand.IVoiceNote & {
  keyTiming?: IPrepareHumanHandVoiceTimingKeyTiming;
  fretTiming?: IPrepareHumanHandVoiceTimingFretTiming;
};
