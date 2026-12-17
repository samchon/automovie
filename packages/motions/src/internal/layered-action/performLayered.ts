import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { ILayeredAction } from "./ILayeredAction";

/**
 * Perform an action whose parameters decide its clock and its operations.
 *
 * The feet and the trunk act on the entered body, the limbs act on what they
 * carry and the last layer acts on the limbs.
 */
export function performLayered<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  action: ILayeredAction<Instant>,
): ReturnType<typeof whole> {
  const {
    timing,
    overlay = false,
    body = [],
    limbs = [],
    effects = [],
    ...policy
  }: typeof action = action;
  const binding: IAutoMovieMotionHumanBinding<string, string> = {
    ...policy,
    timing: timing as IAutoMovieMotionHumanPhases.ISequence<string, string>,
    groups: [body, limbs, effects] as readonly (readonly IAutoMovieMotionHumanOperand[])[],
  };
  return (overlay ? layer : whole)(context, binding);
}

const whole: ReturnType<typeof declare> = declare(false);
const layer: ReturnType<typeof declare> = declare(true);

/** Declare the three layers, as a whole action or over another one. */
function declare(
  overlay: boolean,
): ReturnType<typeof prepareBuiltinMotion<string, string>> {
  return prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<string, string>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        { type: "inputs", index: 0, over: [0] },
        { type: "inputs", index: 1, over: [0, 1] },
        { type: "inputs", index: 2, over: [0, 1, 2] },
      ],
      policy: overlay ? { overlay } : {},
    }));
}
