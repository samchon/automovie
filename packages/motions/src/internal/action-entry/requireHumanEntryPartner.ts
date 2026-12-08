import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type {
  AutoMovieMotionHumanEntry,
} from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Require a named performer other than the acting subject. */
export function requireHumanEntryPartner(
  context: IAutoMovieMotionHumanActionContext,
  props: AutoMovieMotionHumanEntry.IPartner,
): string {
  if (props.partner !== undefined && props.partner !== context.subject)
    return props.partner;
  throw new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: props.axis,
    value: props.partner ?? null,
    reason:
      props.partner === undefined
        ? "the act needs another performer, and none is named"
        : `${context.subject} cannot act with itself`,
    fix: `set ${props.axis} to another performer`,
  });
}
