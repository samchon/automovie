import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";
import { ROPE_TRAVERSE_CUTS } from "./ROPE_TRAVERSE_CUTS";

/**
 * Traverse a fixed rope or bar from a single entered grip.
 */
export function apparatusRopeTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IRopeTraverse>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { seconds, hold = 0, ...course }: AutoMovieMotionHumanApparatus.IRopeTraverse = context.params;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "traverse", length: seconds, fixed: true, event: false },
      { name: "settle", length: hold, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.climb(context, {
      phases,
      route: { ...course, type: "hands" },
      start: "start",
      end: "settle",
    }),
    parts: [],
    family: "ropeTraverse",
    decisive: "settle",
    interrupts: ROPE_TRAVERSE_CUTS,
  });
}
