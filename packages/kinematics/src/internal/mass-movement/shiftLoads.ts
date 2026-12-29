import type { ILevelPoint } from "./ILevelPoint";
import type { ILoadAsk } from "./ILoadAsk";
import type { ILoadNode } from "./ILoadNode";
import { prepareShiftLoads } from "./prepareShiftLoads";

/**
 * Move the nodes of a load as little as gives the mass over them what is asked.
 *
 * What is asked depends evenly on the nodes, so the nearest nodes solve one small linear system. A
 * node on a support that is a line moves along it alone, and one on a point stays.
 * Where supports do not bear them, a convex program finds how much of it those give that they bear, rank
 * by rank, and a last one the nearest nodes that give as much but for what each ask can spare.
 *
 * @reference Kajita, S. et al. (2003). Biped Walking Pattern Generation by Using Preview Control of
 *   Zero-Moment Point. IEEE ICRA, 1620-1626.
 * @reference Wieber, P.-B. (2006). Trajectory Free Linear Model Predictive Control for Stable Walking
 *   in the Presence of Strong Perturbations. IEEE-RAS Humanoids, 137-142.
 * @returns How far each node moves, or `null` where the program finds none.
 */
export function shiftLoads(
  nodes: readonly ILoadNode[],
  asks: readonly ILoadAsk[],
  close: number,
): readonly ILevelPoint[] | null {
  return prepareShiftLoads()(nodes, asks, close);
}
