import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IModelMember } from "./IModelMember";

/** An anchor's frame, fixed to one part or to the model. */
export interface IModelLocation {
  /** The part or line the frame is fixed to, or `null` for the model. */
  readonly member: IModelMember | null;

  /** The frame in that part's, or in the model's. */
  readonly frame: IAutoMovieRigidTransform;
}
