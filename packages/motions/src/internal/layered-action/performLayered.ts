import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { prepareCarrierBinding } from "../motion-compiler/prepareCarrierBinding";
import type { ILayeredAction } from "./ILayeredAction";
import type { LayeredBySide } from "./LayeredBySide";

/**
 * Perform an action whose parameters decide its clock and its operations.
 *
 * The feet and the trunk act on the entered body, the limbs act on what they
 * carry and the last layer acts on the limbs. An action stated for each side
 * plays the side its rule picks; every side plays over or alone, as the
 * leftmost one does.
 */
export function performLayered<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  action: LayeredBySide<Instant>,
  carried?: readonly [string, Omit<ILayeredAction<Instant>, "overlay" | "chained">],
): ReturnType<ReturnType<typeof declare>> {
  const { overlay = false, chained = false }: ILayeredAction<Instant> = leftmost(action);
  const prepare: ReturnType<typeof declare> =
    DECLARED[Number(overlay) * 2 + Number(chained)]!;
  return carried === undefined
    ? prepare(context, bind(action))
    : prepareCarrierBinding(prepare, context, bind(action), carried[0], bind(carried[1]));
}

/** The action of the left side of every rule and the holding answer of every fact. */
function leftmost<Instant extends string>(
  action: LayeredBySide<Instant>,
): ILayeredAction<Instant> {
  return "by" in action
    ? leftmost(action.left)
    : "when" in action
      ? leftmost(action.then)
      : action;
}

/** Bind an action's clock and layers, with what may happen instead. */
function bind<Instant extends string>(
  action: LayeredBySide<Instant>,
): IAutoMovieMotionHumanBinding<string, string> {
  if ("by" in action)
    return {
      sided: { by: action.by, left: bind(action.left), right: bind(action.right) },
    };
  if ("when" in action)
    return {
      against: {
        when: action.when,
        then: bind(action.then),
        otherwise: bind(action.otherwise),
      },
    };
  const {
    overlay: _overlay,
    chained: _chained,
    timing,
    body = [],
    limbs = [],
    effects = [],
    instead,
    ...policy
  }: ILayeredAction<Instant> = action;
  return {
    ...policy,
    timing: timing as IAutoMovieMotionHumanPhases.ISequence<string, string>,
    groups: [body, limbs, effects] as readonly (readonly IAutoMovieMotionHumanOperand[])[],
    ...(instead === undefined
      ? {}
      : { instead: { when: instead.when, play: bind(instead.play) } }),
  };
}

/** By overlay, then chained body: the four declarations, each made once. */
const DECLARED: readonly ReturnType<typeof declare>[] = [
  declare(false, false),
  declare(false, true),
  declare(true, false),
  declare(true, true),
];

/**
 * Declare the three layers, as a whole action or over another one, with a body
 * whose operations act each on the entered body or each over the ones before.
 */
function declare(
  overlay: boolean,
  chained: boolean,
): ReturnType<typeof AutoMovieMotionCompiler.human<string, string>> {
  return AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [
      chained
        ? { type: "inputs", index: 0, chained: true }
        : { type: "inputs", index: 0, over: [0] },
      { type: "inputs", index: 1, over: [0, 1] },
      { type: "inputs", index: 2, over: [0, 1, 2] },
    ],
    policy: overlay ? { overlay } : {},
  });
}
