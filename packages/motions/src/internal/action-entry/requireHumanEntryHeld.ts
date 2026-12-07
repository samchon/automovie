import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanEntry,
} from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Resolve the requested holding hand or select the right from two holders. */
export function requireHumanEntryHeld(
  context: IAutoMovieMotionHumanActionContext,
  props: AutoMovieMotionHumanEntry.IHeld,
): AutoMovieHumanSide {
  const left: boolean = context.entry.holds.left === props.prop;
  const right: boolean = context.entry.holds.right === props.prop;
  const side: AutoMovieHumanSide | undefined =
    right && props.side !== "left"
      ? "right"
      : left && props.side !== "right"
        ? "left"
        : undefined;
  if (side !== undefined) return side;
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: props.axis,
    value: props.prop,
    feasible: {
      kind: "alternatives",
      values: Object.values(context.entry.holds),
    },
    reason:
      props.side === undefined
        ? `no hand holds ${props.prop} as the act starts`
        : `the ${props.side} hand does not hold ${props.prop} as the act starts`,
    fix: `take ${props.prop} up in the ${props.side ?? "left or right"} hand before the act`,
  });
}
