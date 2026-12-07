import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";

/**
 * Mount and cross a fixed level rope with alternating hand grips and foot hooks.
 */
export function apparatusMonkeyTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IMonkeyTraverse>,
): IAutoMovieMotionHumanPrepared {
  const { entry, ...route }: AutoMovieMotionHumanApparatus.IMonkeyTraverse = context.params;
  const course: IAutoMovieMotionHumanBase.IPreparedRopeTraverse =
    AutoMovieMotionHumanBase.prepareRopeTraverse(context, {
      ...route,
      kind: "traverse",
      style: "monkey",
      ...(entry === undefined ? {} : { entry }),
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...course,
    yields: [],
    parts: [],
  });
}
