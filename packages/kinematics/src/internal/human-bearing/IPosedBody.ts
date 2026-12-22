import type { IAutoMovieResolvedBones, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

/** A performer as the reference of the coupling shows it at one instant. */
export interface IPosedBody {
  readonly rig: IRig;
  readonly root: IAutoMovieRigidTransform;
  readonly bones: IAutoMovieResolvedBones;
}
