import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieSwingTwistRegion,
} from "@automovie/interface";

import { build } from "./build";

export function prepareSwingTwistRegion(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): IAutoMovieSwingTwistRegion {
  const table: Float64Array = build(constraint, joint);
  return { constraint, table, greatest: Math.max(...table) };
}
