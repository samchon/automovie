import type { AutoMovieRingPlacement, IAutoMovieVector2 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { edgeCrossesRay } from "../planar-intersection/edgeCrossesRay";
import type { IPlanEntry } from "./IPlanEntry";
import { footprintBounds } from "./footprintBounds";
import { planEntry } from "./planEntry";
import { preparePlanSearch } from "./preparePlanSearch";
import { withinFootprintRim } from "./withinFootprintRim";

/** Share one edge index between boundary distance and ray parity. */
export function preparePlanRing(
  plan: readonly IAutoMovieVector2[],
  ordinal: number,
  world: boolean = false,
): {
  readonly bounds: IPlanEntry;
  readonly place: (x: number, z: number) => AutoMovieRingPlacement;
} {
  if (plan.length === 0 || (!world && plan.length < 3))
    return { bounds: planEntry(ordinal, 0, 0, 0, 0), place: () => "outside" };
  const edges: IPlanEntry[] = plan.map((a, index) => {
    const b = plan[(index + 1) % plan.length]!;
    return planEntry(
      index, Math.min(a.x, b.x), Math.max(a.x, b.x),
      Math.min(a.y, b.y), Math.max(a.y, b.y),
    );
  });
  const bounds: IPlanEntry = footprintBounds(ordinal, edges);
  const { low, high } = bounds;
  // Halve before subtracting so opposite finite coordinates cannot overflow.
  const reach: number = world
    ? Math.max(Math.abs(low[0]!), Math.abs(high[0]!), Math.abs(low[2]!), Math.abs(high[2]!))
    : Math.max(high[0]! / 2 - low[0]! / 2, high[2]! / 2 - low[2]! / 2);
  const local: number = weldDistance(reach);
  const search = preparePlanSearch(edges);
  function place(x: number, z: number): AutoMovieRingPlacement {
    const rim: number = world ? weldDistance(Math.max(reach, Math.abs(x), Math.abs(z))) : local;
    if (low[0]! - x > rim || x - high[0]! > rim ||
        low[2]! - z > rim || z - high[2]! > rim) return "outside";
    let inside: boolean = false;
    const boundary: boolean = search(x, z, (index) => {
      const a = plan[index]!;
      const b = plan[(index + 1) % plan.length]!;
      if (edges[index]!.low[0]! - x <= rim && withinFootprintRim(a, b, x, z, rim))
        return true;
      if (edgeCrossesRay(a.x, a.y, b.x, b.y, x, z)) inside = !inside;
      return false;
    }, true, rim);
    return boundary ? "boundary" : inside ? "inside" : "outside";
  }
  return { bounds, place };
}
