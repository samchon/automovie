import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A channel's value at one time. */
export type KeyChannelValue = number | IAutoMovieVector3 | IAutoMovieQuaternion;
