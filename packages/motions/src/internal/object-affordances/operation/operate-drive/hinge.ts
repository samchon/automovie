import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperateDrive,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/**
 * A hinged leaf's line: the vertical through the point the mechanism names (a
 * door's), or else the operated prop's own hinge articulation (`IPart.line`),
 * however it lies: a gun cock's cross pin.
 * Parameter context: The operation's context.
 * Parameter mechanism: The hinge mechanism.
 * Parameter part: The operated part, when the prop articulates.
 * Returns: The line.
 * When the mechanism names no point and the handle
 * rides no hinge articulation.
 */
export function hinge(
  context: IAutoMovieMotionHumanActionContext,
  mechanism: IAutoMovieMotionHumanOperateDrive.IHingeMechanism,
  part: IAutoMovieMotionHumanOperateDrive.IPart | undefined,
): IAutoMovieMotionHumanOperateDrive.IHinge {
  if (mechanism.hinge !== undefined)
    return {
      point: context.prepareAim(mechanism.hinge)(context.offset).point,
    };
  if (part?.line !== undefined) return part.line;
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "kind",
    value: "hinge",
    reason:
      "a hinged leaf names no hinge point and its handle rides no hinge articulation of a prop",
    fix: "give the hinge line's point, or operate a handle that rides a prop's hinge",
  });
}
