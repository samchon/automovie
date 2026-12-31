import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";

const boundary = AutoMovieGeometryPlanarHull.prepareVertices(0, 1);
const perimeter = AutoMovieGeometryPlanarHull.prepareBoundaryLength(0, 1);

/**
 * Measure a moving tape on the actual active hull. Each edge takes
 * the tangential component of the relative motion of its endpoints.
 * A closed tape has no response to a common translation or rotation.
 */
export function measureHumanTapeChange(
  points: readonly (readonly [x: number, y: number, dx: number, dy: number, dx2?: number, dy2?: number])[],
): { length: number; slope: number; second: number } {
  const hull = boundary(points);
  let slope = 0;
  let second = 0;
  for (let i = 0; i < hull.length; ++i) {
    const a = hull[i]!, b = hull[(i + 1) % hull.length]!;
    const x = b[0] - a[0], y = b[1] - a[1];
    const length = Math.sqrt(x * x + y * y);
    if (length === 0) continue;
    slope += (x * (b[2] - a[2]) + y * (b[3] - a[3])) / length;
    if (a[4] !== undefined && b[4] !== undefined)
      second += (x * (b[4] - a[4]) + y * (b[5]! - a[5]!)) / length;
  }
  return { length: perimeter(hull), slope, second };
}
