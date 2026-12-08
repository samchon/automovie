import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IOfSupports {
  points: IAutoMovieVector3[];
  owners: AutoMovieHumanoidBone[];
}
