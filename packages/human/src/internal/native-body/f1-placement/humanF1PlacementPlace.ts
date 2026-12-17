import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IAutoMovieHumanF1Placement } from "../f1-contracts/IAutoMovieHumanF1Placement";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";
import { humanF1PlacementRepose } from "./humanF1PlacementRepose";

/**
 * A family placed at a pose: its `centres`, its `up` and each relief's `axis` and `turn` read from the table through the posed frames,
 * by the family's and the reliefs' own names, and every other field as given. A family derived from a stored one (other tips, a phase
 * rule) keeps its name and is placed the same; a twin is the reflection of the placed family, never placed itself. A family whose
 * path has another count of centres than the table names for it was laid on another path and is refused.
 */
export function humanF1PlacementPlace(
  family: IAutoMovieHumanConicLoft.IFamily,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
): IAutoMovieHumanConicLoft.IFamily {
  return humanF1PlacementRepose(family, at).family;
}
