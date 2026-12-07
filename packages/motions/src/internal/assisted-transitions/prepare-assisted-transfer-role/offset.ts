import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieVector3,
  IAutoMovieMotionFrameTargetOffset,
} from "@automovie/interface";
import { IDENTITY } from "../../reference-frames/IDENTITY";

/**
 * A point offset in a site's own frame.
 */
export function offset(
  site: IAutoMovieMotionFrameTargetSite,
  position: IAutoMovieVector3,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> {
  return {
    type: "offset",
    of: site,
    transform: { position, rotation: IDENTITY },
  };
}
