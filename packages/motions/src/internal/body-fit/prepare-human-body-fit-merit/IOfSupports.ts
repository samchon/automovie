import type {
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

export interface IOfSupports {
  points: IAutoMovieVector3[];
  owners: AutoMovieHumanoidBone[];
}
