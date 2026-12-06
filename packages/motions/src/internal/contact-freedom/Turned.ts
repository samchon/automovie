import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A rotation read at the site's asked rotation and the hand's.
 */
export type Turned = (
  asked: IAutoMovieQuaternion,
  hand: IAutoMovieQuaternion,
) => IAutoMovieQuaternion;
