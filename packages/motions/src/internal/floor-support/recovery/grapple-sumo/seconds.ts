import type { Kind as GrappleSumoKind } from "./Kind";
import { SECONDS as GRAPPLE_SUMO_SECONDS } from "../grapple-sumo-2/SECONDS";

/**
 * A scene's default length, seconds.
 */
export function seconds(kind: GrappleSumoKind): number {
  return GRAPPLE_SUMO_SECONDS[kind];
}
