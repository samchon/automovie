import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IJoint as IHumanHoldMeshJoint } from "./IJoint";

/** A contact whose authored or reference offset the common solve retains. */
export interface IContact {
  a: IHumanHoldMeshJoint;
  b: IHumanHoldMeshJoint;
  offset?: IAutoMovieVector3;
}
