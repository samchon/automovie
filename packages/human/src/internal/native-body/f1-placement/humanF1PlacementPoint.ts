import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACING_TABLE } from "../f1/HUMAN_F1_PLACING_TABLE";
import { resolveHumanPlacementPoint } from "../placement/resolveHumanPlacementPoint";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/** A stored F1 point in the figure's frame, mm: `o + A q` in its segment's frame. */
export function humanF1PlacementPoint(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
  locals?: IAutoMovieHumanF1Placement.ILocals,
): AutoMovieVector3Tuple {
  return resolveHumanPlacementPoint(HUMAN_F1_PLACING_TABLE, name, at, locals);
}
