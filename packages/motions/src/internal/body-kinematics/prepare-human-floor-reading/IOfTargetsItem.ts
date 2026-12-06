import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IOfTargetsItem {
  bone: AutoMovieHumanoidBone;
  point?: IAutoMovieVector3;
}
