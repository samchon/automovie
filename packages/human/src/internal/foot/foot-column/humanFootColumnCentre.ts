import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootColumnLaw,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { HUMAN_FOOT_COLUMN_LAWS } from "./HUMAN_FOOT_COLUMN_LAWS";

/**
 * A border's place on the column's law at a height in lateral malleolus
 * heights: its malleolus's centre.
 *
 * @param which The border.
 * @param frame The foot's frame.
 * @param height Height in lateral malleolus heights.
 * @returns The place, world mm.
 */
export function humanFootColumnCentre(
  which: "lateral" | "medial",
  frame: IAutoMovieHumanFootFrame.IFrame,
  height: number,
): AutoMovieVector3Tuple {
  const plan: IAutoMovieHumanFootColumnLaw.IPlan = HUMAN_FOOT_COLUMN_LAWS[which].get();
  return frame.at(plan.along(height), plan.across(height), height * frame.H);
}
