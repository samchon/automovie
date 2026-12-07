import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanContactFreedomAcross } from "./humanContactFreedomAcross";
import { humanContactFreedomUnresolved } from "./humanContactFreedomUnresolved";

/**
 * The hand-frame directions a rotation residual off `held` is linearised
 * along: the turns that are not free. A residual is in the hand's frame,
 * where a free axis is the freedom's own, so a turn about it is no residual
 * to linearise. None for a frame held whole: every direction.
 * Parameter freedom: The contact's freedom.
 * Returns: The unit directions; none for every direction.
 */
export function humanContactFreedomResidual(
  freedom: IAutoMovieMotionContactFreedom | undefined,
): readonly IAutoMovieVector3[] | undefined {
  if (freedom === undefined) return undefined;
  switch (freedom.type) {
    case "fixed":
      return undefined;
    case "sphere":
      // A palm free round a ball turns every way within its band.
      return freedom.round === undefined
        ? humanContactFreedomAcross(freedom.normal)
        : [];
    case "slab":
      return humanContactFreedomAcross(freedom.normal);
    case "cylinder":
      return humanContactFreedomAcross(freedom.axis);
    case "hook":
      return [
        AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(freedom.axis, freedom.across),
        ),
      ];
    case "ring":
      // Free about the axis and about the rim: only the turn about the
      // centre's direction is held.
      return [AutoMovieEngineVector3.normalize(freedom.inward)];
    case "cone":
      // A line free within its cone turns every way within its bounds.
      return [];
    case "path":
      throw humanContactFreedomUnresolved();
  }
}
