import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IBuilt } from "./IBuilt";

/**
 * A pose built, its open contacts placed.
 */
export interface ILaid extends IBuilt {
  /** The holds carried. */
  carried: readonly IAutoMovieMotionHumanSegment.IHeld[];

  /** The contacts' fits; none where none is open. */
  contact: IAutoMovieMotionHumanComposed.Seeds | undefined;
}
