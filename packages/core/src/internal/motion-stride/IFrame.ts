import type { IAutoMovieMotionStride } from "@automovie/interface";

/**
 * What a stance's plant and a swing's sample read: the carrier, the mount, the
 * lift and the planned window.
 */
export type IFrame = Pick<
  IAutoMovieMotionStride.IPlace,
  "carrier" | "mount" | "lift" | "range" | "foothold" | "start" | "end"
>;
