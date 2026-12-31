import type { IAutoMoviePartFrameOnly } from "@automovie/interface";

/** Add the frame discriminant and keep any stated sites. */
export function declarePartFrame(
  ports: IAutoMoviePartFrameOnly["ports"],
  sites?: IAutoMoviePartFrameOnly["sites"],
): IAutoMoviePartFrameOnly {
  return sites !== undefined
    ? { type: "frame", ports, sites }
    : { type: "frame", ports };
}
