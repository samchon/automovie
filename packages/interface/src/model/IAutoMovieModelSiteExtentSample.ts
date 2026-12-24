import type { IAutoMovieModelExtentSample } from "./IAutoMovieModelExtentSample";

/** Signed support polygon limits in metres from the model origin. */
export interface IAutoMovieModelSiteExtentSample extends Pick<
  IAutoMovieModelExtentSample,
  "min" | "max"
> {
  readonly type: "siteExtent";
}
