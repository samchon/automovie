import type { IAutoMoviePartPort } from "@automovie/interface";

/** State a port whose frame, acceptance and optional fit stay as authored. */
export function declarePort(
  frame: IAutoMoviePartPort["frame"],
  accepts?: IAutoMoviePartPort["accepts"],
  fit?: IAutoMoviePartPort["fit"],
): IAutoMoviePartPort {
  return {
    frame,
    accepts: accepts ?? "both",
    ...(fit !== undefined ? { fit } : {}),
  };
}
