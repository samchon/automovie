import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { resolveHumanPlacementFrame } from "../placement/resolveHumanPlacementFrame";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/** One segment's frame; a name the tree lacks is refused. */
export function humanF1PlacementFrame(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
): IAutoMovieHumanSegmentFrame {
  return resolveHumanPlacementFrame(name, at);
}
