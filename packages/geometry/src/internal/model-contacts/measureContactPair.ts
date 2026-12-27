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
  const overlap: boolean = [0, 1, 2].every(
    (axis: number): boolean =>
      here.low[axis]! <= there.high[axis]! &&
      there.low[axis]! <= here.high[axis]!,
  );
  const crossing: boolean =
    overlap &&
    (there.crossing().crosses(here.crossing()) ||
      here.crossing().crosses(there.crossing()));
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
