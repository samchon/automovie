import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPad as IPrepareHumanPinchJacobianPad } from "./IPad";

/** The posed pads and their offset resolved along the index normal. */
export interface IFrame {
  thumb: IPrepareHumanPinchJacobianPad;
  index: IPrepareHumanPinchJacobianPad;
  between: IAutoMovieVector3;
  along: number;
}
