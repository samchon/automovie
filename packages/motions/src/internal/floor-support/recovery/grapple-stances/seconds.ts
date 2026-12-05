import type { IAutoMovieMotionHumanGrapple } from "@automovie/interface";

import { is as grappleSumoIs } from "../grapple-sumo/is";
import { seconds as grappleSumoSeconds } from "../grapple-sumo/seconds";
import { rows as grappleStancesRows } from "./rows";

/**
 * Read the default duration for a scene, in seconds.
 */
export function seconds(kind: IAutoMovieMotionHumanGrapple.Kind): number {
  return grappleSumoIs(kind)
    ? grappleSumoSeconds(kind)
    : grappleStancesRows[kind].seconds;
}
