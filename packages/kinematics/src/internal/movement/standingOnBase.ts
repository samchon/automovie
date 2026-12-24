import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

/** A standing body's weight line must intersect its original support polygon. */
export function standingOnBase(
  segment: IAutoMoviePhysicalSegment,
): ((frame: Frame) => boolean) | null {
  const points: Vector[] = [];
  for (const shape of segment.shapes) {
    const world = Rigid.preparePoint(shape.transform);
    if (shape.kind === "hull") points.push(...shape.points.map(world));
    else if (shape.kind === "box") {
      const h = shape.halfExtents;
      for (const x of [-h.x, h.x])
        for (const y of [-h.y, h.y])
          for (const z of [-h.z, h.z]) points.push(world({ x, y, z }));
    } else return null;
  }
  const bottom = points.reduce((min, p) => Math.min(min, p.y), Infinity);
  const base = Math3.prepareConvexHull2D()(
    points.filter((p) => p.y === bottom),
  );
  const center = segment.centerOfMass;
  if (base.length < 3 || center.y <= bottom) return null;
  return ({ rotation }) => {
    const down = Q.rotateVector(Q.inverse(rotation), { x: 0, y: -1, z: 0 });
    if (down.y >= 0) return false;
    const p = V.addScaled(center, down, (bottom - center.y) / down.y);
    return (
      Balance.evaluateSupportMargin(
        { x: p.x, y: bottom, z: p.z },
        base,
        Film.FILM_REFINEMENT,
      ).status === "supported"
    );
  };
}
