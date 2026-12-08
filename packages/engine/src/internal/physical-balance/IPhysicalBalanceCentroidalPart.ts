import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** A segment of the centroidal task with its body and its aim point. */
export interface IPhysicalBalanceCentroidalPart {
  segment: IAutoMoviePhysicalSegment;
  rigid: AutoMovieEngineXpbdBody;
  aim: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
