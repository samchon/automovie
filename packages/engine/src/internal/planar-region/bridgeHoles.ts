import type {
  IAutoMovieProfilePoint,
  IAutoMovieRegionRing,
} from "@automovie/interface";

import { bridgeIsClear } from "./bridgeIsClear";
import type { IPlanarHoleBridge } from "./IPlanarHoleBridge";

/**
 * Fold every hole into the outer ring along a bridge nothing else crosses.
 *
 * The bridge is a segment travelled in both directions, so the region becomes
 * one ring an ear clipper can consume while the void stays a void: the two
 * traversals meet nothing between them. Pending holes are searched in declared
 * order for a visible bridge. A sheltered hole waits until the hole screening
 * it joins the outer boundary, so declaration order cannot make a valid region
 * impossible. Floating-point predicates can still exhaust the search and
 * refuse.
 */
export function bridgeHoles(
  points: readonly IAutoMovieProfilePoint[],
  rings: readonly IAutoMovieRegionRing[],
): number[] {
  const loops: number[][] = rings.map((span: IAutoMovieRegionRing): number[] =>
    Array.from(
      { length: span.count },
      (_unused: unknown, index: number): number => span.start + index,
    ),
  );
  const shapes: IAutoMovieProfilePoint[][] = rings.map(
    (span: IAutoMovieRegionRing): IAutoMovieProfilePoint[] =>
      points.slice(span.start, span.start + span.count),
  );
  const ring: number[] = [...loops[0]!];
  const pending: Set<number> = new Set(
    Array.from(
      { length: loops.length - 1 },
      (_: unknown, index: number): number => index + 1,
    ),
  );
  while (pending.size !== 0) {
    let bridge: IPlanarHoleBridge | undefined;
    search: for (const hole of pending)
      for (let at: number = 0; at < ring.length; ++at)
        for (let from: number = 0; from < loops[hole]!.length; ++from)
          if (
            bridgeIsClear(points, shapes, ring, loops, pending, hole, at, from)
          ) {
            bridge = { hole, at, from };
            break search;
          }
    if (bridge === undefined)
      throw new Error(
        "polygon triangulation could not find a visible hole bridge",
      );
    const hole: number = bridge.hole;
    const rotated: number[] = [
      ...loops[hole]!.slice(bridge.from),
      ...loops[hole]!.slice(0, bridge.from),
    ];
    const anchor: number = ring[bridge.at]!;
    const tail: number[] = ring.splice(bridge.at + 1);
    for (const index of rotated) ring.push(index);
    ring.push(rotated[0]!, anchor);
    for (const index of tail) ring.push(index);
    pending.delete(hole);
  }
  return ring;
}
