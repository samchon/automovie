import type { IAutoMovieCompilerLocated } from "../../compiler/IAutoMovieCompilerLocated";
import type { IAutoMovieError } from "../../errors/IAutoMovieError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";
import type { IAutoMovieMotionTransformTrack } from "./IAutoMovieMotionTransformTrack";

/** A captured or composed frame, preserving any originating movement refusal. */
export interface IAutoMovieMotionFrameOutput {
  /** The result category. */
  readonly type: "frame";

  /** Authored use that requested this result. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** A transform reader in world metres or the source law's findings. */
  readonly value: IAutoMovieResult<
    IAutoMovieMotionTransformTrack,
    IAutoMovieCompilerLocated<IAutoMovieError>,
    null
  >;
}
