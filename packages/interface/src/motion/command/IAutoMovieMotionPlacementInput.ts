import type { IAutoMovieMotionTimePlacement } from "../target/IAutoMovieMotionTimePlacement";

/** Place source instants at an offset with a finite positive scale. */
export interface IAutoMovieMotionPlacementInput {
  /** Binding category. */
  readonly type: "placement";

  /** Name in the current scope. */
  readonly name: string;

  /** Film seconds at source zero and film seconds per source second. */
  readonly value: IAutoMovieMotionTimePlacement;
}
