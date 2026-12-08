import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

/** One emitted station's plane, radius reader and quarter metadata. */
export interface Row {
  station: number;
  frame: IAutoMovieLoftSectionFrame;
  radius: (phi: number) => number;
  view: IAutoMovieLoftChain.IView | undefined;
}
