import { IAutoMovieKeyframe, type IAutoMoviePose } from "@automovie/interface";

import type { IFramePin } from "./IFramePin";

export interface ICorrectFrameMoment {
  keyframe: IAutoMovieKeyframe;

  /**
   * The frame's pins, in the order their windows pin them.
   */
  pins: readonly IFramePin[];
  referencePose: IAutoMoviePose | undefined;
}
