import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The world angular rates and the orientation of the rotor frame. */
export interface IRotorcraftArcAttitude {
  rotation: () => IAutoMovieQuaternion;
  rate: IAutoMovieVector3;
  moment: (inertia: IAutoMovieVector3) => IAutoMovieVector3;
}
