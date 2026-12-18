import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";

/** A named part in the model. */
export interface IModelPlacement {
  /** Its frame. */
  readonly frame: IAutoMovieRigidTransform;

  /** Its solids, each with its frame. */
  readonly solids: readonly (readonly [
    IModelSolid,
    IAutoMovieRigidTransform,
  ])[];
}
