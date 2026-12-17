import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { prepareMonkeyTraverse } from "./prepareMonkeyTraverse";

/**
 * Mount and cross a fixed level rope with alternating hand grips and foot hooks.
 */
export function apparatusMonkeyTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IMonkeyTraverse>,
): ReturnType<typeof prepareMonkeyTraverse> {
  const { entry, ...route }: AutoMovieMotionHumanApparatus.IMonkeyTraverse = context.params;
  return prepareMonkeyTraverse(
    context,
    {
      ...route,
      kind: "traverse",
      style: "monkey",
      ...(entry === undefined ? {} : { entry }),
    },
    {},
  );
}
