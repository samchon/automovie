import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement, IAutoMovieHumanF1Placing } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { REFERENCE } from "./REFERENCE";
import { frame } from "./frame";

export function point(name: string, at: IAutoMovieHumanF1Placement.IFrames = REFERENCE, locals?: IAutoMovieHumanF1Placement.ILocals): AutoMovieVector3Tuple {
  const placed: IAutoMovieHumanF1Placing.IPlaced | undefined = AutoMovieHumanF1Placing.POINTS[name];
  if (placed === undefined) throw new Error("f1 has no point " + name);
  return AutoMovieHumanSegmentFrame.toWorld(
    frame(placed.frame, at),
    locals === undefined ? placed.local : locals(name),
  );
}
