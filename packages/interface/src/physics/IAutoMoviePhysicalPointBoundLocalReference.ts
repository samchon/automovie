import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePhysicalPointBound } from "./IAutoMoviePhysicalPointBound";

/** A fixed point in the reference bone's local frame. */
export interface IAutoMoviePhysicalPointBoundLocalReference
  extends IAutoMoviePhysicalPointBound.IReferenceBone {
  /** Discriminator of a fixed local point; optional for earlier records. */
  type?: "local";

  /** Fixed point in the reference bone's local metre frame. */
  localPoint: IAutoMovieVector3;

  /** A fixed point excludes a collider support selection. */
  shape?: never;
}
