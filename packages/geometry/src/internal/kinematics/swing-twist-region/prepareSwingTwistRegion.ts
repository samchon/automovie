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
  let greatest: number = -Infinity;
  for (let i: number = 0; i < table.length; ++i) {
    const value: number = table[i]!;
    if (value > greatest) greatest = value;
  }
  return { constraint, table, greatest };
}
