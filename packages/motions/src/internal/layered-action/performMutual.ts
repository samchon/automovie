import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import type { IMutualAction } from "./IMutualAction";

/**
 * Perform one role of an act on the clock that all its performers agree on.
 *
 * The layers are those of `performLayered`.
 */
export function performMutual<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  action: IMutualAction<Instant>,
): ReturnType<ReturnType<typeof AutoMovieMotionCompiler.human<string, string>>> {
  const {
    timing,
    overlay = false,
    body = [],
    limbs = [],
    effects = [],
    ...policy
  }: typeof action = action;
  return AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "agreed", ...timing },
    base: { type: "entered", props: {} },
    parts: [
      { type: "inputs", index: 0, over: [0] },
      { type: "inputs", index: 1, over: [0, 1] },
      { type: "inputs", index: 2, over: [0, 1, 2] },
    ],
    policy: overlay ? { overlay } : {},
  })(context, {
    ...policy,
    groups: [body, limbs, effects] as readonly (readonly IAutoMovieMotionHumanOperand[])[],
  });
}
