import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionOccurrence } from "./IAutoMovieMotionOccurrence";

/** A hand and lift can be admitted before the grip geometry is available. */
export interface IAutoMovieMotionPickUpLiftOutput {
  /** The selected admission result. */
  readonly type: "pickUpLift";

  /** The use that requested the admission. */
  readonly occurrence: IAutoMovieMotionOccurrence;

  /** Height in metres. An admitted lift still needs a reachable grasp. */
  readonly value: IAutoMovieResult<{
    readonly side: AutoMovieHumanSide;
    readonly height: number;
    readonly defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
  }, IAutoMovieMotionError, null>;
}
