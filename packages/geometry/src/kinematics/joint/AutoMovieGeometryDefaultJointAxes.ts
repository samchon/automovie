import type { IAutoMovieJointAxes } from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../../internal/kinematics/joint-axes/DEFAULT_JOINT_AXES";

/** The default clinical basis: flexion→X, abduction→Z, twist→Y. */
export const AutoMovieGeometryDefaultJointAxes: IAutoMovieJointAxes =
  DEFAULT_JOINT_AXES;
