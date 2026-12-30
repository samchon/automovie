import type { ILoadPlace } from "./ILoadPlace";
import type { IMassSolution } from "./IMassSolution";

/** The farthest place in a direction, or how the search ended. */
export interface IBoundedReach {
  readonly type: IMassSolution["type"];
  readonly place: ILoadPlace;

  /** Displacement induced by the original force and constraint residuals, metres. */
  readonly error?: number;
}
