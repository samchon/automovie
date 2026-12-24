import type { IAutoMovieBodyMeasure, IAutoMovieVector3 } from "@automovie/interface";

import { SceneBuild } from "./SceneBuild";

/**
 * Where a catcher presents the glove's palm: its centre from the standing
 * pelvis along the catcher's root frame as the action begins (`+X` left, `+Y`
 * up, `+Z` ahead), metres, held there in the world while the squat lowers the
 * body.
 *
 * It lies nearly an arm ahead, over the shank and a third of the thigh, a little
 * to the side of the glove. No study places a catcher's target; the shares give
 * an average man the place that these scenes had for every catcher.
 *
 * @param measure The catcher's measures.
 * @returns The place.
 */
export function catcherGlove(measure: IAutoMovieBodyMeasure): IAutoMovieVector3 {
  return {
    x: 0.6 * measure.shoulderHalfWidth,
    y: -0.7 * measure.thigh,
    z: 0.95 * SceneBuild.arm(measure),
  };
}
