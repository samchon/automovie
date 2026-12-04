import type { IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { REFERENCE } from "./REFERENCE";

export function frame(
  name: string,
  at: IAutoMovieHumanF1Placement.IFrames = REFERENCE,
): IAutoMovieHumanSegmentFrame {
  const found: IAutoMovieHumanSegmentFrame | undefined = at.get(name);
  if (found === undefined) throw new Error("f1 has no segment " + name);
  return found;
}
