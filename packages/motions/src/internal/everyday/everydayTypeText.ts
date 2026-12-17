import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTypeText,
} from "@automovie/interface";

import { compileEverydayTypeText } from "./compileEverydayTypeText";

/**
 * Type the text with both index fingers from the entry posture.
 */
export function everydayTypeText(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTypeText.IParams>,
): ReturnType<typeof compileEverydayTypeText> {
  return compileEverydayTypeText(context, context.params, {});
}
