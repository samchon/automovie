import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalShape } from "./IAutoMoviePhysicalShape";

/** A solid oriented box. */
export interface IAutoMoviePhysicalShapeBox
  extends IAutoMoviePhysicalShape.IBase {
  /** Solid oriented box. */
  kind: "box";

  /** Positive local half-extents, metres. */
  halfExtents: IAutoMovieVector3;
}
