import type { IAutoMovieInspectionLabel } from "./IAutoMovieInspectionLabel";

/**
 * A requested label left off the picture, with the reason it was omitted.
 *
 * The anchor keeps its projected pixel even when that pixel lies outside the
 * raster, so a reader can still find what was asked for.
 */
export interface IAutoMovieInspectionDroppedLabel extends IAutoMovieInspectionLabel {
  /** Why the label is not painted. */
  reason: IAutoMovieInspectionDroppedLabel.Reason;
}

/** Reasons an inspection label is dropped. */
export namespace IAutoMovieInspectionDroppedLabel {
  /**
   * - `overlap`: its painted box overlaps a label kept before it.
   * - `offscreen`: its anchor projects outside the raster's sides.
   * - `behind-camera`: its anchor lies behind the camera's eye.
   * - `depth-clipped`: its anchor lies in front of the camera but before the near
   *   plane or past the far plane.
   */
  export type Reason =
    | "overlap"
    | "offscreen"
    | "behind-camera"
    | "depth-clipped";
}
