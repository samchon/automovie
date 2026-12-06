import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IKeyTiming as IPrepareHumanHandVoiceTimingKeyTiming } from "./IKeyTiming";
import type { IFretTiming as IPrepareHumanHandVoiceTimingFretTiming } from "./IFretTiming";

/** A voice note with its key or fret timing. */
export type Note = IAutoMovieMotionHumanHand.IVoiceNote & {
  keyTiming?: IPrepareHumanHandVoiceTimingKeyTiming;
  fretTiming?: IPrepareHumanHandVoiceTimingFretTiming;
};
