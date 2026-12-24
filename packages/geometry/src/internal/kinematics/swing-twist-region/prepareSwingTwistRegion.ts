import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMovieSwingTwistRegion,
} from "@automovie/interface";

import { build } from "./build";
import { readSwingTwistBorder } from "./readSwingTwistBorder";

/** Prepare the directions that a constraint admits: its measured border, else the reach of its intervals. */
export function prepareSwingTwistRegion(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): IAutoMovieSwingTwistRegion {
  const table: Float64Array =
    readSwingTwistBorder(constraint, joint) ?? build(constraint, joint);
  let greatest: number = -Infinity;
  for (let i: number = 0; i < table.length; ++i) {
    const value: number = table[i]!;
    if (value > greatest) greatest = value;
  }
  return { constraint, table, greatest };
}