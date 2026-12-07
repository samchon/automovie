import type { IAutoMovieVector3 } from "@automovie/interface";

import { MAX_ARC_STEP } from "./MAX_ARC_STEP";

/**
 * The circumscribed arc nodes of every wrapped corner of one wound ring.
 *
 * With the free side on the left, a corner the free region wraps is a right
 * turn. The free side's normal there sweeps clockwise from the incoming edge's
 * left normal to the outgoing one's, through the turn angle; that sweep is cut
 * into equal steps of at most 45 degrees, and each step contributes the vertex
 * at its middle direction, `r / cos(step / 2)` from the corner, where the two
 * tangents of its ends meet.
 */
export function arcNodes(
  ring: readonly IAutoMovieVector3[],
  radius: number,
): IAutoMovieVector3[] {
  const nodes: IAutoMovieVector3[] = [];
  for (let index: number = 0; index < ring.length; ++index) {
    const before: IAutoMovieVector3 =
      ring[(index + ring.length - 1) % ring.length]!;
    const corner: IAutoMovieVector3 = ring[index]!;
    const after: IAutoMovieVector3 = ring[(index + 1) % ring.length]!;
    const ix: number = corner.x - before.x;
    const iz: number = corner.z - before.z;
    const ox: number = after.x - corner.x;
    const oz: number = after.z - corner.z;
    const cross: number = ix * oz - iz * ox;
    if (cross >= 0) continue;
    const turn: number = Math.atan2(cross, ix * ox + iz * oz);
    const steps: number = Math.ceil(-turn / MAX_ARC_STEP);
    const step: number = turn / steps;
    const reach: number = radius / Math.cos(step / 2);
    const normal: number = Math.atan2(ix, -iz);
    for (let part: number = 0; part < steps; ++part) {
      const direction: number = normal + (part + 0.5) * step;
      nodes.push({
        x: corner.x + reach * Math.cos(direction),
        y: 0,
        z: corner.z + reach * Math.sin(direction),
      });
    }
  }
  return nodes;
}
