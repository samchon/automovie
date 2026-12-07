import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Require the seat and both planted feet to bear on stationary supports.
 */
export function baseRequireStationarySeatAndFeet(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IStationarySeatAndFeet,
): void {
  const stationary: Map<string, boolean> = new Map();
  const end: number = context.offset + props.duration;
  for (const part of ["seat", "leftFoot", "rightFoot"] as const) {
    const contact: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, part);
    const support: IAutoMovieMotionHumanEntryState.ISupport["support"] | undefined =
      contact?.kind === (part === "seat" ? "seat" : "plant")
        ? contact.support
        : undefined;
    if (support?.kind === "ground") continue;
    if (support?.kind === "prop") {
      let fixed: boolean | undefined = stationary.get(support.subject);
      if (fixed === undefined) {
        const reader: IAutoMovieMotionHumanPropReader = context.prop(
          support.subject,
        );
        fixed = reader.restsThrough?.(end) ?? false;
        stationary.set(support.subject, fixed);
      }
      if (fixed) continue;
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: part,
      reason: props.reason,
      fix: props.fix,
    });
  }
}
