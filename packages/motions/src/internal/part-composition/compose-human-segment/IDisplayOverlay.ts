import type { Build } from "./Build";
import type { IPlacedOverlay } from "./IPlacedOverlay";

/** The controls of an overlay bound to the current display body. */
export interface IDisplayOverlay extends IPlacedOverlay {
  /** The overlay written over one build and faded against another. */
  build(over: Build, without: Build): Build;
}
