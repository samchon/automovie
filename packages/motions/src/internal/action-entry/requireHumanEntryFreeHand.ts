import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanEntry,
} from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanEntrySupport } from "./readHumanEntrySupport";

/** Require the hand to hold nothing and bear no weight at entry. */
export function requireHumanEntryFreeHand(
  context: IAutoMovieMotionHumanActionContext,
  props: AutoMovieMotionHumanEntry.IFree,
): AutoMovieHumanSide {
  const prop: string | undefined =
    props.side === "left"
      ? context.entry.holds.left
      : context.entry.holds.right;
  const borne: IAutoMovieMotionHumanEntryState.ISupport | null = readHumanEntrySupport(
    context,
    `${props.side}Hand`,
  );
  if (prop === undefined && borne === null) return props.side;
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: props.axis,
    value: prop ?? `${props.side}Hand`,
    reason:
      prop === undefined
        ? `the ${props.side} hand bears on a support as the act starts`
        : `the ${props.side} hand holds ${prop} as the act starts`,
    fix: `release the ${props.side} hand before the act, or use the other hand`,
  });
}
