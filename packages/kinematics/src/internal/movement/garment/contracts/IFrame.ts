import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IReaction } from "./IReaction";
import type { IState } from "./IState";

/** The projected material after one stroke. */
export interface IFrame {
  /** Projected world XYZ triples in the original physical order. */
  readonly positions: Float64Array;
  readonly reactions: readonly IReaction[];
  /** World position of the slider, including during a pause. */
  readonly slider: IAutoMovieVector3 | null;
  /** Continue from here or retain an earlier state for a separate branch. */
  readonly next: IState;
}
