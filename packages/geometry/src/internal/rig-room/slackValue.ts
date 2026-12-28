import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { RigTie } from "./RigTie";
import { followLaw } from "./followLaw";
import { sumValue } from "./sumValue";

/** The slack of a tie that `slackOf` gives, for whoever reads no slope of it. */
export function slackValue(
  rig: IAutoMovieResolvedRig,
  tie: RigTie,
  values: ArrayLike<number>,
): number {
  return tie.type === "sum"
    ? sumValue(tie, values)
    : values[tie.follower]! - followLaw(rig, tie, values).value;
}
