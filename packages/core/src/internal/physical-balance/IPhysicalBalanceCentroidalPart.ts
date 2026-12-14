import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/AutoMovieCoreXpbdBody";

/** A segment of the centroidal task with its body and its aim point. */
export interface IPhysicalBalanceCentroidalPart {
  segment: IAutoMoviePhysicalSegment;
  rigid: AutoMovieCoreXpbdBody;
  aim: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
