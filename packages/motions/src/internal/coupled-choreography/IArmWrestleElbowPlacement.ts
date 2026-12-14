import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IArmWrestleBearing } from "./IArmWrestleBearing";

/** The seated pose and its verified elbow support. */
export interface IArmWrestleElbowPlacement {
  pose: IAutoMoviePose;
  elbow: IAutoMovieVector3;
  support: IAutoMovieRigidTransform;
  pitch: number;
  bearing: IArmWrestleBearing;
}
