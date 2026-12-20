import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshPath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanReach,
  IAutoMoviePlanarPoint,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { dressingFailure } from "./dressingFailure";

/**
 * Measure the current material loop used to align for threading (Clegg et al.
 * 2015, Animating Human Dressing, §5.1). Use the engine's Newell plane and
 * simple-polygon queries at the supplied key. The centred disk stays inside
 * the projected boundary because its radius is the nearest edge distance.
 * The simplicity check takes quadratic time in the rim's vertex count.
 *
 * @see https://faculty.cc.gatech.edu/~turk/paper_pages/2015_animating_human_dressing/animating_dressing.pdf
 */
export function measureHumanThreadOpening(
  rim: readonly IAutoMovieVector3[],
): IAutoMovieResult<IAutoMovieMotionHumanReach.IThreadOpening, IAutoMovieMotionError, null> {
  function refuse(value: number | null, reason: string) {
    return dressingFailure("opening", value, reason);
  }
  const limit: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
  if (rim.length < 3)
    return refuse(rim.length, "the material rim needs at least three vertices");

  const origin: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(rim);
  const offsets: IAutoMovieVector3[] = rim.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.subtract(point, origin),
  );
  const [nx, ny, nz]: AutoMovieVector3Tuple = AutoMovieGeometryMeshPath.newell(
    offsets.map(AutoMovieGeometryVector3.toTuple),
  );
  const area: IAutoMovieVector3 = { x: nx, y: ny, z: nz };
  if (AutoMovieGeometryVector3.length(area) <= limit * limit)
    return refuse(null, "the material rim encloses no resolvable area");
  const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(area);
  let deviation: number = 0;
  for (const offset of offsets)
    deviation = Math.max(
      deviation,
      Math.abs(AutoMovieGeometryVector3.dot(offset, normal)),
    );
  if (deviation > limit)
    return refuse(
      deviation,
      `the material rim departs from its plane by more than ${limit} m`,
    );

  const edge: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    offsets[1]!,
    offsets[0]!,
  );
  const tangent: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
    edge,
    normal,
    -AutoMovieGeometryVector3.dot(edge, normal),
  );
  if (AutoMovieGeometryVector3.length(tangent) === 0)
    return refuse(null, "the material rim begins with a collapsed projected edge");
  const x: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(tangent);
  const y: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(normal, x);
  const projected: IAutoMovieVector3[] = offsets.map(
    (offset: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: AutoMovieGeometryVector3.dot(offset, x),
      y: AutoMovieGeometryVector3.dot(offset, y),
      z: 0,
    }),
  );
  const polygon: typeof AutoMovieGeometryPlanarGeometry =
    AutoMovieGeometryPlanarGeometry;
  if (
    polygon.polygonShortestEdge(projected) === 0 ||
    !polygon.polygonIsSimple(projected)
  )
    return refuse(null, "the projected material rim has a collapsed or crossing edge");

  const centre: IAutoMoviePlanarPoint = polygon.outlineCentroid(projected);
  if (!polygon.pointInPolygon(centre, projected))
    return refuse(null, "the projected centroid lies outside the material opening");
  const point: IAutoMovieVector3 = { ...centre, z: 0 };
  let clearance: number = Infinity;
  for (const [index, first] of projected.entries()) {
    const last: IAutoMovieVector3 = projected[(index + 1) % projected.length]!;
    const next: IAutoMovieVector3 = projected[(index + 2) % projected.length]!;
    if (
      polygon.pointOnSegment(first, last, next) ||
      polygon.pointOnSegment(next, first, last)
    )
      return refuse(null, "the projected material rim doubles back along an edge");
    clearance = Math.min(
      clearance,
      AutoMovieGeometryMath.preparePointSegmentDistance(first, last)(point),
    );
  }
  if (!(Number.isFinite(clearance) && clearance > 0))
    return refuse(clearance, "the projected centroid has no clearance from the rim");
  const value: IAutoMovieMotionHumanReach.IThreadOpening = {
    centre: AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.addScaled(origin, x, centre.x),
      y,
      centre.y,
    ),
    normal,
    clearance,
  };
  return { success: true, value };
}
