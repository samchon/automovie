import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IArmWrestleBearing } from "./IArmWrestleBearing";

/** The seated pose and its verified elbow support. */
export interface IArmWrestleElbowPlacement {
  pose: IAutoMoviePose;
  wrist: IAutoMovieResolvedBone;
  elbow: IAutoMovieVector3;
  support: IAutoMovieRigidTransform;
  pitch: number;
  bearing: IArmWrestleBearing;
}
