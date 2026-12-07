import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import type { IBuilt } from "./IBuilt";
import type { IOverlayPath } from "./IOverlayPath";

/**
 * Builds a pose at a film second.
 */
export type Build = (
  t: number,
  carried: readonly IAutoMovieMotionHumanSegment.IHeld[],
  near: IAutoMovieMotionHumanComposed.INear | undefined,
  entering: number | undefined,
  anchors: IAutoMovieMotionHumanComposed.IAnchors | undefined,
  path?: IOverlayPath,
) => IBuilt;
