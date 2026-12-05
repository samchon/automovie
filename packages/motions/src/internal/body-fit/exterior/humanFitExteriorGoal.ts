import { HUMAN_FIT_EXTERIOR_HELD_GOAL } from "../HUMAN_FIT_EXTERIOR_HELD_GOAL";
import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";

/**
 * The local model and merit share this same signed separation target.
 */
export function humanFitExteriorGoal(pair: IHumanFitExteriorPair): number {
  return pair.held === true
    ? HUMAN_FIT_EXTERIOR_HELD_GOAL
    : (pair.clearance ?? 0);
}
