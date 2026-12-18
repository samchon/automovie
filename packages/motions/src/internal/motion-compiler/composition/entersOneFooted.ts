import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * Whether exactly one foot bears as the action is entered.
 *
 * The operation `oneFooted` and the phase length of that tag share this reader.
 */
export function entersOneFooted(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
): boolean {
  const { left, right }: typeof context.entry.feet = context.entry.feet;
  return left.planted !== right.planted;
}
