import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IOfReadBearers {
  points: IAutoMovieVector3[];
  owners: AutoMovieHumanoidBone[];
}
