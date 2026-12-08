import type {
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanHandToFaceArm,
} from "@automovie/interface";

import type { ITooled } from "./ITooled";

/**
 * A hand with its tool and the arm that lays it at the face.
 */
export interface ILaid extends ITooled {
  rest: IAutoMovieMotionHumanArmAngles.IAngles;
  arm: IAutoMovieMotionHumanHandToFaceArm.IArm;
}
