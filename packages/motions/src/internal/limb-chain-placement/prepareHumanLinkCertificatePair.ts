import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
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
  const gjk: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(offset);
  // Model and placements use the same ordered collider profile.
  return (
    a: IAutoMovieMotionHumanColliders.IPlaced,
    b: IAutoMovieMotionHumanColliders.IPlaced,
  ): number => {
    const theirs: AutoMovieEnginePhysicsGjkTypes.ISolid[] = other.solids.map(
      (solid: ISolid): AutoMovieEnginePhysicsGjkTypes.ISolid => solid(b.pose),
    );
    let least: number = Infinity;
    for (const solidAt of one.solids) {
      const solid: AutoMovieEnginePhysicsGjkTypes.ISolid = solidAt(a.pose);
      for (const target of theirs) {
        least = Math.min(least, gjk(solid, target).lower - offset);
        if (least <= 0) return least;
      }
    }
    return least;
  };
}
