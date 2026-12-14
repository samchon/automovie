import { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

export interface IPenetration {
  frame: number;
  time: number;
  from: AutoMovieHumanoidBone;
  otherFrom: AutoMovieHumanoidBone;
  depth: number;
  pointA: IAutoMovieVector3;
  pointB: IAutoMovieVector3;
}
