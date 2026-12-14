import {
  AutoMovieCorePhysics,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type {
  IHumanLinkCertificateSolid as ISolid,
} from "./IHumanLinkCertificateSolid";
import {
  prepareHumanLinkCertificateSegment,
} from "./prepareHumanLinkCertificateSegment";

/** Bind the pair's certificate to two prepared segments. */
export function prepareHumanLinkCertificatePair(
  one: ReturnType<typeof prepareHumanLinkCertificateSegment>,
  other: ReturnType<typeof prepareHumanLinkCertificateSegment>,
): (
  a: IAutoMovieMotionHumanColliders.IPlaced,
  b: IAutoMovieMotionHumanColliders.IPlaced,
) => number {
  const offset: number = Math.max(one.offset, other.offset);
  const gjk: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeGjk> =
    AutoMovieCorePhysics.preparePhysicalShapeGjk(offset);
  // Model and placements use the same ordered collider profile.
  return (
    a: IAutoMovieMotionHumanColliders.IPlaced,
    b: IAutoMovieMotionHumanColliders.IPlaced,
  ): number => {
    const theirs: AutoMovieCorePhysicsGjkTypes.ISolid[] = other.solids.map(
      (solid: ISolid): AutoMovieCorePhysicsGjkTypes.ISolid => solid(b.pose),
    );
    let least: number = Infinity;
    for (const solidAt of one.solids) {
      const solid: AutoMovieCorePhysicsGjkTypes.ISolid = solidAt(a.pose);
      for (const target of theirs) {
        least = Math.min(least, gjk(solid, target).lower - offset);
        if (least <= 0) return least;
      }
    }
    return least;
  };
}
