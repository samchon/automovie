import type { IAutoMovieModelContact } from "@automovie/interface";

import { measureMeshGap } from "../mesh-separation/measureMeshGap";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { share } from "./share";

/** Measure in declaration order, including the gap of disjoint boxes. */
export function measureContactPair(
  here: IPlacedContactPart,
  there: IPlacedContactPart,
  contact: number,
): IAutoMovieModelContact {
  const overlap: boolean =
    here.low[0]! <= there.high[0]! &&
    there.low[0]! <= here.high[0]! &&
    here.low[1]! <= there.high[1]! &&
    there.low[1]! <= here.high[1]! &&
    here.low[2]! <= there.high[2]! &&
    there.low[2]! <= here.high[2]!;
  // Both piercing and coplanar overlap predicates are symmetric in the pair;
  // traverse the smaller triangle list against the larger hierarchy once.
  const crossing: boolean =
    overlap &&
    (here.areas.length <= there.areas.length
      ? there.crossing().crosses(here.crossing())
      : here.crossing().crosses(there.crossing()));
  const gap: number = crossing
    ? 0
    : measureMeshGap(here.surface, there.surface);
  const inside: number = share(here, there);
  const otherInside: number = share(there, here);
  return {
    part: here.id,
    other: there.id,
    gap,
    inside,
    otherInside,
    relation: crossing
      ? "crossing"
      : inside === 1 || otherInside === 1
        ? "contained"
        : gap <= contact
          ? "touching"
          : "apart",
  };
}
