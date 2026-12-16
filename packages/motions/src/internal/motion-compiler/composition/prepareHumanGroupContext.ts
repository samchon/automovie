import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";

/** Admit every layer before observing a single payload or requesting the row inputs. */
export function prepareHumanGroupContext(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome,
  parts: readonly (IAutoMovieMotionHumanAuthoring.IPartOutcome | undefined)[],
  over: readonly number[],
): IAutoMovieMotionHumanActionContext | undefined {
  for (const slot of over) {
    const item: typeof base | undefined = slot === 0 ? base : parts[slot - 1];
    if (item === undefined || ("success" in item && !item.success)) return undefined;
  }
  return extendHumanAuthoringContext(context, over.map((slot: number): IAutoMovieMotionHumanPreparedPart => {
    const item: typeof base = slot === 0 ? base : parts[slot - 1]!;
    return "success" in item ? item.value! : item;
  }));
}
