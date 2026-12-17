import type { IAutoMovieEnvironmentHeightAnchor } from "./IAutoMovieEnvironmentHeightAnchor";
import type { IAutoMovieEnvironmentHeightLocal } from "./IAutoMovieEnvironmentHeightLocal";

/** A level: a height in the content's frame, or the one of another's anchor. */
export type IAutoMovieEnvironmentHeight =
  | IAutoMovieEnvironmentHeightLocal
  | IAutoMovieEnvironmentHeightAnchor;
