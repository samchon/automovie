import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { resolveHumanPlacementDirection } from "../placement/resolveHumanPlacementDirection";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/** A stored F1 direction in the figure's frame: `A q` in its segment's frame. */
export function humanF1PlacementDirection(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
): AutoMovieVector3Tuple {
  return resolveHumanPlacementDirection(HUMAN_F1_PLACING_TABLE, name, at);
}
