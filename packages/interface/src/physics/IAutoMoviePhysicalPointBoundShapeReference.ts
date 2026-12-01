import type { IAutoMoviePhysicalPointBound } from "./IAutoMoviePhysicalPointBound";

/** A collider support point along the bound's axis. */
export interface IAutoMoviePhysicalPointBoundShapeReference
  extends IAutoMoviePhysicalPointBound.IReferenceBone {
  /** Discriminator of a collider support point; optional for earlier records. */
  type?: "shape";

  /** Collider whose current support point along axis supplies the reference. */
  shape: string;

  /** A collider support selection excludes a fixed local point. */
  localPoint?: never;
}
