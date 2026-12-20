import type {
  IAutoMovieJointAxes,
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross } from "../../vectors/vector3";

export function swingTwistBasisFromNormalized(
  basis: IAutoMovieJointAxes,
): IAutoMovieSwingTwistBasis.IBasis {
  const u: IAutoMovieVector3 = basis.twist;
  const e1: IAutoMovieVector3 = basis.flexion;
  return {
    u,
    f: basis.flexion,
    a: basis.abduction,
    e1,
    e2: cross(u, e1),
  };
}
