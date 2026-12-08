import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * Whether the performance places a performer of that subject.
 */
export function isPerformer(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): boolean {
  try {
    context.performer(subject);
    return true;
  } catch {
    return false;
  }
}
