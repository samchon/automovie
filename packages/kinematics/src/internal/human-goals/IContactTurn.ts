import type { IAutoMovieVector3 } from "@automovie/interface";

/** How far one surface may turn on another about a line through their contact. */
export interface IContactTurn {
  /** The unit line in the surface that turns. */
  readonly axis: IAutoMovieVector3;
  /** Degrees. Both ends are zero for a contact that may not turn. */
  readonly from: number;
  readonly to: number;
  /** The turn to try first. */
  readonly bias: number;
}
