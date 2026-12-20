import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionHumanPrepared } from "../human/performance/IAutoMovieMotionHumanPrepared";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** The requested human result of one command. */
export interface IAutoMovieMotionHumanOutput {
  /** The result category. */
  readonly type: "human";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Result in the producing law’s original units and failure policy. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieCompilerLocated<IAutoMovieMotionError>,
    IAutoMovieMotionHumanPrepared | null
  >;
}
