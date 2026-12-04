import type { AutoMovieVector3Tuple, IAutoMovieHumanFootColumnLaw, IAutoMovieHumanFootFrame, IAutoMovieHumanFootGuide, IAutoMovieHumanFootWebLine } from "@automovie/interface";
import { AutoMovieHumanFootGuide } from "../../../generation/AutoMovieHumanFootGuide";

import { KNOTS } from "./types/KNOTS";
import { LAWS } from "./LAWS";

export function knots(
  which: "lateral" | "medial",
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
): AutoMovieVector3Tuple[] {
  const plan: IAutoMovieHumanFootColumnLaw.IPlan = LAWS[which].get();
  return AutoMovieHumanFootGuide.fanned(
    frame,
    line,
    KNOTS[which].map(
      (
        q: IAutoMovieHumanFootGuide.IFanKnot,
      ): IAutoMovieHumanFootGuide.IFanKnot => [
        q[0],
        plan.along(q[4]),
        plan.across(q[4]),
        q[3],
        q[4],
      ],
    ),
  );
}
