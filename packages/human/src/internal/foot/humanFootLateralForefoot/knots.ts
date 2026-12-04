import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame, IAutoMovieHumanFootWebLine } from "@automovie/interface";
import { AutoMovieHumanFootGuide } from "../../../generation/AutoMovieHumanFootGuide";

import { KNOTS } from "./types/KNOTS";

export function knots(
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
): AutoMovieVector3Tuple[] {
  return AutoMovieHumanFootGuide.fanned(frame, line, KNOTS);
}
