import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IJoint as IHumanHoldMeshJoint } from "./IJoint";

/** A joint the common solve keeps at a fixed place. */
export interface IAnchor extends IHumanHoldMeshJoint {
  point: IAutoMovieVector3;
}
