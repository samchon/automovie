import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Crosses the rope on both hands and both hooked feet. */
export function apparatusMonkeyTraverse(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.IMonkeyTraverse>,
): ReturnType<typeof prepare> {
  const { clock, operation }: ReturnType<
    typeof AutoMovieMotionHumanBase.prepareRopeTraverse
  > = AutoMovieMotionHumanBase.prepareRopeTraverse({
    ...context.params,
    kind: "traverse",
    style: "monkey",
  });
  return prepare(context, { timing: clock, operands: [operation] });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"traversing">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"traversing">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "climb", index: 0 },
      parts: [],
      policy: {},
    }));
