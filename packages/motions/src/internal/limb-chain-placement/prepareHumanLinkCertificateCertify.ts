import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";

/**
 * A lower bound on the signed distance from every probe of a segment to a
 * convex shape. A cast, the solid the segment's shapes sweep between two read
 * waypoints widened by their stray (`AutoMovieEnginePhysics.physicalShapeGjkCast`), bounds every
 * probe over the interval the same way.
 * Parameter offset: How far the segment's probes lie outside its own shapes, at
 * most, metres (`IAutoMovieMotionHumanAuditTangleModel.IPart.offset`).
 * Returns: The reader of the clearance, in metres, from the segment's shapes
 * or casts, another solid, and a floor. A finite floor stops the read once
 * settled. Negative infinity reads without an early floor stop. An unresolved
 * separation can yield negative infinity.
 */
export function prepareHumanLinkCertificateCertify(
  offset: number,
): (
  solids: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[],
  shape: AutoMovieEnginePhysicsGjkTypes.ISolid,
  floor: number,
) => number {
  return (
    solids: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[],
    shape: AutoMovieEnginePhysicsGjkTypes.ISolid,
    floor: number,
  ): number => {
    if (solids.length === 0) return Infinity;
    const gjk: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
      AutoMovieEnginePhysics.preparePhysicalShapeGjk(
        floor === -Infinity ? undefined : floor + offset,
      );
    let least: number = Infinity;
    for (const solid of solids) {
      least = Math.min(least, gjk(solid, shape).lower - offset);
      if (least < floor) return least;
    }
    return least;
  };
}
