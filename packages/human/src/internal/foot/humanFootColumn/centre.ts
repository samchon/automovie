import type { AutoMovieVector3Tuple, IAutoMovieHumanFootColumnLaw, IAutoMovieHumanFootFrame } from "@automovie/interface";

import { LAWS } from "./LAWS";

export function centre(
  which: "lateral" | "medial",
  frame: IAutoMovieHumanFootFrame.IFrame,
  height: number,
): AutoMovieVector3Tuple {
  const plan: IAutoMovieHumanFootColumnLaw.IPlan = LAWS[which].get();
  return frame.at(plan.along(height), plan.across(height), height * frame.H);
}
