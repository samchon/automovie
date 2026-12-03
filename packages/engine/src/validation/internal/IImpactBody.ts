import { IAutoMovieVector3 } from "@automovie/interface";

/** The mass, velocity and surface response of one impacting body. */
export interface IImpactBody {
  mass: number;
  velocity: IAutoMovieVector3;
  restitution: number;
  hardness: number;
  penetrability: number;
}
