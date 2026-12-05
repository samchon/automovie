import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";
import { humanFitExteriorGoal } from "./humanFitExteriorGoal";

/**
 * The physical miss of the same target used by the pair's model row.
 */
export function humanFitExteriorMiss(pair: IHumanFitExteriorPair): number {
  const delta: number = humanFitExteriorGoal(pair) - pair.contact.distance;
  return pair.held === true ? Math.abs(delta) : Math.max(0, delta);
}
