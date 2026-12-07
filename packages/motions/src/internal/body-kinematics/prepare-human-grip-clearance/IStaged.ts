import type { AutoMovieEnginePhysics } from "@automovie/engine";

import type { IGroup } from "./IGroup";

/** A group's phalanges with each one's prepared distance to each shape. */
export interface IStaged extends IGroup {
  pairs: readonly (readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
  >[])[];
}
