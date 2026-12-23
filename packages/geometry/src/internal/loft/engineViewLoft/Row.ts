import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

/** One emitted station's plane, radius reader and quarter metadata. */
export interface Row {
  station: number;
  frame: IAutoMovieLoftSectionFrame;
  radius: (phi: number) => number;
  chain?: IAutoMovieViewChain.ISection;
  view: IAutoMovieLoftChain.IView | undefined;
}
