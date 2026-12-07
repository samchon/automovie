import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import type { IMeetingClaspPair } from "./IMeetingClaspPair";

/** Prepare the full profile shape pairs involving either forearm. */
export function prepareMeetingClaspClearance(
  first: readonly IAutoMovieMotionHumanColliders.ISegment[],
  second: readonly IAutoMovieMotionHumanColliders.ISegment[],
  forearmA: string,
  forearmB: string,
): (
  a: readonly IHumanColliderPlacementPlaced[],
  b: readonly IHumanColliderPlacementPlaced[],
) => boolean {
  const pairs: IMeetingClaspPair[] = [];
  for (const [i, a] of first.entries())
    for (const [j, b] of second.entries())
      if (a.bone === forearmA || b.bone === forearmB)
        pairs.push({
          first: i,
          second: j,
          shapes: a.shapes.flatMap((u) =>
            b.shapes.map((v) =>
              AutoMovieEnginePhysics.preparePhysicalShapePairDistance(u, v),
            ),
          ),
        });
  return (a, b): boolean =>
    a.length === first.length &&
    b.length === second.length &&
    first.some((segment) => segment.bone === forearmA && segment.shapes.length > 0) &&
    second.some((segment) => segment.bone === forearmB && segment.shapes.length > 0) &&
    pairs.every(({ first, second, shapes }): boolean =>
      shapes.every((distance): boolean => distance(a[first]!.pose, b[second]!.pose) >= 0),
    );
}
