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
  const { overlay = false, ...bound }: typeof action = action;
  return (overlay ? layer : whole)(context, bind(bound));
}

/** Bind an action's clock and layers, with what may happen instead. */
function bind<Instant extends string>(
  action: Omit<ILayeredAction<Instant>, "overlay">,
): IAutoMovieMotionHumanBinding<string, string> {
  const {
    timing,
    body = [],
    limbs = [],
    effects = [],
    instead,
    ...policy
  }: typeof action = action;
  return {
    ...policy,
    timing: timing as IAutoMovieMotionHumanPhases.ISequence<string, string>,
    groups: [body, limbs, effects] as readonly (readonly IAutoMovieMotionHumanOperand[])[],
    ...(instead === undefined
      ? {}
      : { instead: { when: instead.when, play: bind(instead.play) } }),
  };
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
