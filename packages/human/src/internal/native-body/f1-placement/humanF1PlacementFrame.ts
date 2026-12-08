import type {
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { HUMAN_F1_PLACEMENT_REFERENCE } from "./HUMAN_F1_PLACEMENT_REFERENCE";

/** One segment's frame; a name the tree lacks is refused. */
export function humanF1PlacementFrame(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = HUMAN_F1_PLACEMENT_REFERENCE,
): IAutoMovieHumanSegmentFrame {
  const found: IAutoMovieHumanSegmentFrame | undefined = at.get(name);
  if (found === undefined) throw new Error("f1 has no segment " + name);
  return found;
}
