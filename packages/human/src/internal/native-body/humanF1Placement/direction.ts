import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement, IAutoMovieHumanF1Placing } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { REFERENCE } from "./REFERENCE";
import { frame } from "./frame";

export function direction(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = REFERENCE,
): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined =
    AutoMovieHumanF1Placing.DIRECTIONS[name];
  if (placed === undefined) throw new Error("f1 has no direction " + name);
  return AutoMovieHumanSegmentFrame.toWorldDirection(
    frame(placed.frame, at),
    placed.local,
  );
}
