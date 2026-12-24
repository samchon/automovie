import type { IAutoMovieRigJointAxes } from "./IAutoMovieRigJointAxes";
import type { IAutoMovieRigJointBall } from "./IAutoMovieRigJointBall";

/** The freedom of a joint: axes in order, or a ball. */
export type IAutoMovieRigJointMotion = IAutoMovieRigJointAxes | IAutoMovieRigJointBall;
