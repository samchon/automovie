import type { IAutoMovieMotionContactFreedom } from "@automovie/interface";

import type { AutoMovieMotionHumanContactFreedom } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanContactFreedom";
import { humanContactFreedomUnresolved } from "./humanContactFreedomUnresolved";

/**
 * The free axis a fit turns the asked rotation about to find a turn its arm
 * takes, and the bounds of that turn, degrees: a bar's axis, a palm's or a
 * face's normal. None for a frame held whole.
 * Parameter freedom: The contact's freedom.
 * Returns: The axis and its bounds; none.
 */
export function humanContactFreedomAxis(
  freedom: IAutoMovieMotionContactFreedom | undefined,
): AutoMovieMotionHumanContactFreedom.ITurnAxis | undefined {
  if (freedom === undefined) return undefined;
  switch (freedom.type) {
    case "fixed":
      return undefined;
    case "sphere":
      return { axis: freedom.normal, from: -180, to: 180 };
    case "cylinder":
    case "hook":
    case "cone":
      return { axis: freedom.axis, from: -180, to: 180 };
    case "slab":
      return {
        axis: freedom.normal,
        from: freedom.turn?.from ?? -180,
        to: freedom.turn?.to ?? 180,
        ...(freedom.bias === undefined ? {} : { start: freedom.bias }),
      };
    case "path":
      throw humanContactFreedomUnresolved();
    case "ring":
      return {
        axis: freedom.axis,
        from: freedom.arc?.from ?? -180,
        to: freedom.arc?.to ?? 180,
      };
  }
}
