import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import type { IMutualAction } from "./IMutualAction";
import type { ISided } from "./ISided";

/**
 * Perform one role of an act on the clock that all its performers agree on.
 *
 * The layers are those of `performLayered`. A role stated for each side plays
 * the side its rule picks, on the clock and over or alone as the left one does.
 */
export function performMutual<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  action: IMutualAction<Instant> | ISided<IMutualAction<Instant>>,
): ReturnType<ReturnType<typeof AutoMovieMotionCompiler.human<string, string>>> {
  const { timing, overlay = false }: IMutualAction<Instant> =
    "by" in action ? action.left : action;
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
  })(
    context,
    "by" in action
      ? { sided: { by: action.by, left: bind(action.left), right: bind(action.right) } }
      : bind(action),
  );
}

/** Bind a role's layers and policy. */
function bind<Instant extends string>(
  action: IMutualAction<Instant>,
): IAutoMovieMotionHumanBinding<string, string> {
  const {
    timing: _timing,
    overlay: _overlay,
    body = [],
    limbs = [],
    effects = [],
    ...policy
  }: IMutualAction<Instant> = action;
  return {
    ...policy,
    groups: [body, limbs, effects] as readonly (readonly IAutoMovieMotionHumanOperand[])[],
  };
}
