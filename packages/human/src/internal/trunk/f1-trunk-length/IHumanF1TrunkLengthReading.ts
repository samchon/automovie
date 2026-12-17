import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanTrunkLengthDeltas } from "../../trunk-connections/trunk-length/IHumanTrunkLengthDeltas";

/** Shared axis and material deltas for the map, lag and neck reliefs. */
export interface IHumanF1TrunkLengthReading extends IHumanTrunkLengthDeltas {
  /** Unit direction of the placed path. */
  readonly tangent: AutoMovieVector3Tuple;
}
