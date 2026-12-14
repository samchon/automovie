import type { IAutoMoviePhysicalPointBoundLocalReference } from "@automovie/interface";

/** A bone-local reference with its explicit mode. */
export interface ITaggedPhysicalLocalPointReference
  extends IAutoMoviePhysicalPointBoundLocalReference {
  type: "local";
}
