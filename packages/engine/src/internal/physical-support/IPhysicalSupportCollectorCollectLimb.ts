import type {
  IAutoMovieFootfallPattern,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** One limb, its patch colliders' bones and its endpoint's body. */
export interface IPhysicalSupportCollectorCollectLimb {
  limb: IAutoMovieFootfallPattern.ILimb;
  patches: ReadonlySet<string>;
  rigid: AutoMovieEngineXpbdBody;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
}
