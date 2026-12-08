import type {
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { resolveHumanPlacementFrames } from "../placement/resolveHumanPlacementFrames";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/**
 * Resolve F1's segment chain in the figure's frame with a pose applied once,
 * delegating to `resolveHumanPlacementFrames`.
 */
export function humanF1PlacementFrames(
  pose?: IAutoMovieHumanF1Placement.IPose,
  chain: readonly IAutoMovieHumanSegmentJoint[] = HUMAN_F1_PLACING_CHAIN,
): IAutoMovieHumanF1Placement.IFrames {
  return resolveHumanPlacementFrames(
    HUMAN_F1_PLACING_CHAIN,
    HUMAN_F1_PLACEMENT_REFERENCE,
    pose,
    chain,
  );
}
