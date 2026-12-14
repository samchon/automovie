import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IArmWrestleBearing } from "./IArmWrestleBearing";

/** The seated pose and its verified elbow support. */
export interface IArmWrestleElbowPlacement {
  pose: IAutoMoviePose;
  support: IAutoMovieRigidTransform;
  pitch: number;
  bearing: IArmWrestleBearing;
}
