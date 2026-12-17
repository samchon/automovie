import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { resolveHumanPlacementPoints } from "../placement/resolveHumanPlacementPoints";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/** A stored F1 polyline in the figure's frame: `<name>.0`, `<name>.1`, ... */
export function humanF1PlacementPoints(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
): AutoMovieVector3Tuple[] {
  return resolveHumanPlacementPoints(HUMAN_F1_PLACING_TABLE, name, at);
}
