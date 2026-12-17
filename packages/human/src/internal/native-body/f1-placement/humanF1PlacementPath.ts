import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { resolveHumanPlacementPath } from "../placement/resolveHumanPlacementPath";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/** A family's path in the figure's frame using F1's placing preset. */
export function humanF1PlacementPath(
  family: string,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): AutoMovieVector3Tuple[] {
  return resolveHumanPlacementPath(HUMAN_F1_PLACING_TABLE, family, at, locals);
}
