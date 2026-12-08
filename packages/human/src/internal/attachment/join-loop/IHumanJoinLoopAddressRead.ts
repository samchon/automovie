import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

export interface IHumanJoinLoopAddressRead {
  ahead: number;
  frame: IAutoMovieLoftSectionFrame;
  q: AutoMovieVector3Tuple;
}
