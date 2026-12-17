import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";

/**
 * Compose a segment chain into figure-world frames for a supplied pose,
 * reusing a precomputed reference frame map when the chain is identical and
 * no pose override is supplied.
 *
 * Mathematical basis (`Derived`):
 * - Forward kinematics along a parent-first kinematic tree in `SE(3)`:
 *   `o_i = o_p + A_p t_i`, `A_i = A_p R_i` where `R_i = pose(i) ?? R_{i,ref}`
 *   lies in `SO(3)` (preserving orthonormality and right-handedness).
 */
export function resolveHumanPlacementFrames(
  defaultChain: readonly IAutoMovieHumanSegmentJoint[],
  referenceFrames: IAutoMovieHumanF1Placement.IFrames,
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain: readonly IAutoMovieHumanSegmentJoint[] = defaultChain,
): IAutoMovieHumanF1Placement.IFrames {
  return pose === undefined && chain === defaultChain
    ? referenceFrames
    : humanSegmentFrameWorld(chain, pose ?? ((): undefined => undefined));
}
