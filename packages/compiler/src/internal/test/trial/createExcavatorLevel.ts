import type { IAutoMovieFrameOffset } from "@automovie/interface";

import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { turnBy } from "./turnBy";

/** The teeth in a frame that is level when the bucket points down by 60 degrees. */
export function createExcavatorLevel(): IAutoMovieFrameOffset {
  return offsetFrom(onBody("machine", "teeth"), TRIAL_ORIGIN.position, turnBy("x", -60));
}
