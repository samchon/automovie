import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashRoot } from "./IHumanLashRoot";

/** Skin point nearest to a point near a lid. */
export interface IHumanLashAnchor extends Pick<
  IHumanLashRoot,
  "corners" | "weights"
> {
  /** The skin point, metres. */
  readonly point: AutoMovieVector3Tuple;
}
