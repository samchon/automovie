import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { linksApart } from "./linksApart";

/** Whether a joint can move some frames of a body against others of the same body. */
export function isJointedApart(
  rig: IAutoMovieResolvedRig,
  frames: readonly IAutoMovieResolvedFrame[],
  others: readonly IAutoMovieResolvedFrame[],
): boolean {
  return linksApart(rig, frames, others)?.some((link) => rig.links[link]!.count > 0) ??
    true;
}
