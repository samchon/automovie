import type { IAutoMovieMotionHumanGrapple } from "@automovie/interface";

import type { Kind as GrappleSumoKind } from "./Kind";

/**
 * Whether a grapple kind is a sumo bout.
 */
export function is(kind: IAutoMovieMotionHumanGrapple.Kind): kind is GrappleSumoKind {
  return kind === "oshiDashi" || kind === "yoriKiri" || kind === "uwateNage";
}
