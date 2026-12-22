import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewChain,
} from "@automovie/interface";

/** One emitted station's plane, radius reader and quarter metadata. */
export interface Row {
  station: number;
  frame: IAutoMovieLoftSectionFrame;
  radius: (phi: number) => number;
  chain?: IAutoMovieViewChain.ISection;
  view: IAutoMovieLoftChain.IView | undefined;
}
