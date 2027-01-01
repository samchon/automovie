import type { IAutoMovieTransform } from "@automovie/interface";

import type { IModelPose } from "./IModelPose";

/** A line or drawing may also supply a pose without a prepared model. */
export interface IIndexedPose extends IModelPose {
  /** Move a physical site by its carrier even when a joint shares its name. */
  readonly physicalSite?: NonNullable<IModelPose["site"]>;
  /** Addresses into the parts and sites of a prepared model. */
  readonly pointIndex?: {
    /** The first part with an id, or -1. */
    readonly part: (id: string) => number;
    /** The first site with an id, or -1. */
    readonly site: (id: string) => number;
    /** The inverse of a part's rest frame. */
    readonly inverse: (index: number) => IAutoMovieTransform;
  };
}
