import type { AutoMovieCorePhysics } from "@automovie/core";

import type { IGroup } from "./IGroup";

/** A group's phalanges with each one's prepared distance to each shape. */
export interface IStaged extends IGroup {
  pairs: readonly (readonly ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalShapePairDistance
  >[])[];
}
