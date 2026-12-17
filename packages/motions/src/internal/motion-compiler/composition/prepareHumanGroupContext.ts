import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";

/** Materialize the admitted layers once for a nonempty group of complete rows. */
export function prepareHumanGroupContext(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome,
  parts: readonly (IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined)[],
  over: readonly number[],
): IAutoMovieMotionHumanActionContext {
  return extendHumanAuthoringContext(
    context,
    over.map((slot: number): IAutoMovieMotionHumanPreparedPart => {
      const item: typeof base = slot === 0 ? base : parts[slot - 1]!;
      return "success" in item ? item.value! : item;
    }),
  );
}
