import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieMotionGarmentPose as Pose } from "../../../garment/AutoMovieMotionGarmentPose";

/** A non-linear interval supplies the same analytical path for admission and replay. */
export interface ICurvedTrack extends Omit<Pose.ITrack, "check"> {
  /**
   * Certify the whole interval against the performed supports. The returned
   * reader returns the physical positions at a production second. Borrow the two boundary buffers only for this admission call.
   */
  readonly admit: (
    start: Pose.IBoundary, end: Pose.IBoundary, a: ArrayLike<number>, b: ArrayLike<number>,
  ) => IAutoMovieResult<(seconds: number) => number[], IAutoMovieError, null>;
}
