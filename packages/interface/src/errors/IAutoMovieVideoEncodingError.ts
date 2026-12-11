import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** Video encoding inputs could not be admitted. */
export type IAutoMovieVideoEncodingError = IAutoMovieErrorBase<
  "video-encoding",
  "clock" | "frame-rate" | "raster" | "audio" | "controls" | "preview-range"
>;
