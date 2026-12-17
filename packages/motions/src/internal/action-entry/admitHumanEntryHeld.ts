import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** A prop a hand must hold. */
export interface IAdmitHumanEntryHeld {
  /** The prop's subject. */
  prop: string;

  /** The hand that must hold it; either when absent. */
  side?: AutoMovieHumanSide;

  /** The template's input that named the prop. */
  axis: string;
}

/** Read the hand that owns the requested prop at entry. */
export function admitHumanEntryHeld(
  context: IAutoMovieMotionHumanActionContext,
  props: IAdmitHumanEntryHeld,
): IAutoMovieResult<AutoMovieHumanSide, IAutoMovieMotionError, null> {
  const left: boolean = context.entry.holds.left === props.prop;
  const right: boolean = context.entry.holds.right === props.prop;
  const side: AutoMovieHumanSide | undefined =
    right && props.side !== "left"
      ? "right"
      : left && props.side !== "right"
        ? "left"
        : undefined;
  if (side !== undefined) return { success: true, value: side };
  return refuseHumanMotion({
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
  }, context.entry.time);
}
