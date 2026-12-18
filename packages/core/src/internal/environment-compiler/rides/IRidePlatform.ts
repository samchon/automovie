import type {
  IAutoMovieEnvironmentStation,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IOrientedBox } from "../../mesh-separation/IOrientedBox";

/** A station's platform in the ride's frame. */
export interface IRidePlatform {
  /** The station, its length raised to the boarding site's depth. */
  readonly station: IAutoMovieEnvironmentStation;

  /** The middle of its face, `+Y` up and `+Z` along the track. */
  readonly frame: IAutoMovieTransform;

  /** The whole platform. */
  readonly box: IOrientedBox;

  /** The boarding threshold of the car held there. */
  readonly threshold: IAutoMovieTransform;
}
