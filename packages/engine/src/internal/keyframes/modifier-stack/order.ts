import type { IAutoMovieMotionModifier } from "@automovie/interface";
import { STAGES } from "./STAGES";

/**
 * The modifiers in run order: by stage, and within a stage in the order
 * given.
 *
 * @param modifiers The modifiers in the act's order.
 * @returns A new array in run order.
 */
export function order<
  Modifier extends Pick<IAutoMovieMotionModifier<string, unknown>, "stage">,
>(modifiers: readonly Modifier[]): Modifier[] {
  return STAGES.flatMap((stage: IAutoMovieMotionModifier.Stage): Modifier[] =>
    modifiers.filter(
      (modifier: Modifier): boolean => modifier.stage === stage,
    ),
  );
}
