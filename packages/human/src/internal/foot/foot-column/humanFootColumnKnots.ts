import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootColumnLaw,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootGuide,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

import { humanFootGuideFanned } from "../foot-guide/humanFootGuideFanned";
import { HUMAN_FOOT_COLUMN_KNOTS } from "./HUMAN_FOOT_COLUMN_KNOTS";
import { HUMAN_FOOT_COLUMN_LAWS } from "./HUMAN_FOOT_COLUMN_LAWS";

/**
 * A border's knots as world points, front to back, read in the fan's own
 * planes (`AutoMovieHumanFootGuide.fanned`) at their places on the column's
 * law.
 *
 * @param which The border.
 * @param frame The foot's frame.
 * @param line The web line.
 * @returns The knots.
 */
export function humanFootColumnKnots(
  which: "lateral" | "medial",
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
): AutoMovieVector3Tuple[] {
  const plan: IAutoMovieHumanFootColumnLaw.IPlan = HUMAN_FOOT_COLUMN_LAWS[which].get();
  return humanFootGuideFanned(
    frame,
    line,
    HUMAN_FOOT_COLUMN_KNOTS[which].map(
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
