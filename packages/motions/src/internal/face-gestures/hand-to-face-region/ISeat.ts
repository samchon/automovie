import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Place } from "./Place";

/**
 * What a segment prepared: the normal on its pose, from the place and the
 * place's normalized normal.
 */
export type ISeat = (
  place: Place,
  pose: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3,
) => IAutoMovieVector3;
