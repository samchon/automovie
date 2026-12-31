import type { IAutoMovieGarmentRing, IAutoMovieGarmentSection, IAutoMovieGeometryError, IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryPlanarGeometry } from "../../architecture/AutoMovieGeometryPlanarGeometry";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { measureGarmentLoop } from "./measureGarmentLoop";
import { refuseGarmentWearer } from "./refuseGarmentWearer";

/** Split each declared edge where it crosses the transverse axes of the ring. */
export function ringSection(
  ring: IAutoMovieGarmentRing,
  center: IAutoMovieVector3,
): IAutoMovieResult<IAutoMovieGarmentSection, IAutoMovieGeometryError, null> {
  const up = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.subtract(ring.line[ring.line.length - 1]!, ring.line[0]!),
  );
  const left = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(up, ring.front));
  const front = AutoMovieGeometryVector3.cross(left, up);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const loop = ring.points.map((point) => {
    const offset = AutoMovieGeometryVector3.subtract(point, center);
    const x = AutoMovieGeometryVector3.dot(left, offset);
    const y = AutoMovieGeometryVector3.dot(front, offset);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    return { x, y };
  });
  if (!AutoMovieGeometryPlanarGeometry.polygonIsSimple(loop) ||
      AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 0 }, loop, AutoMovieGeometryPlanarGeometry.planarRounding(loop)) < 0)
    return refuseGarmentWearer("ring", center, "Expected a simple ring enclosing its centre.");
  const result = measureGarmentLoop(center, loop, [], left, front, up, ring.points);
  if (!result.success) return result;
  const { frontLeft, frontRight, backLeft, backRight } = result.value;
  return {
    success: true,
    value: { center, frontLeft, frontRight, backLeft, backRight, shape: { width: maxX - minX, depth: maxY - minY } },
  };
}
