import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionLeggedMoved } from "../entity/legged/IAutoMovieMotionLeggedMoved";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** The requested leggedMove result of one command. */
export interface IAutoMovieMotionLeggedMoveOutput {
  /** The result category. */
  readonly type: "leggedMove";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionLeggedMoved,
    IAutoMovieCompilerLocated<IAutoMovieMotionError>,
    null
  >;
}
