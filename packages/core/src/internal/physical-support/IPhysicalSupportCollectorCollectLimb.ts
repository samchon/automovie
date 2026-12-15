import type {
  IAutoMovieFootfallPattern,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** One limb, its patch colliders' bones and its endpoint's body. */
export interface IPhysicalSupportCollectorCollectLimb {
  limb: IAutoMovieFootfallPattern.ILimb;
  patches: ReadonlySet<string>;
  rigid: AutoMovieCoreXpbdBody;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
