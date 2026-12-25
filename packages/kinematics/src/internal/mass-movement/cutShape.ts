import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarIntersectionOperations as Crossings,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Part of its size by which a border is moved out, so that a point on it stays inside through rounding. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/**
 * Cut a convex shape in space by the upright walls over a convex border, and give its corners.
 *
 * A shape is a point, an edge or a flat face. Its plan is cut, and the height comes back
 * from the edge or from the plane of the face. A face that stands upright is cut by its edges.
 *
 * @param border Corners in the plane. Their heights are not read.
 */
export function cutShape(
  shape: readonly Vector[],
  border: readonly Vector[],
): readonly Vector[] {
  const [first, last]: readonly [Vector, Vector] = [shape[0]!, shape.at(-1)!];
  let height: (x: number, z: number) => number = () => first.y;
  if (shape.length === 2) {
    const [dx, dz]: readonly [number, number] = [
      last.x - first.x,
      last.z - first.z,
    ];
    const square: number = dx * dx + dz * dz;
    if (square === 0)
      return cutShape([first.y < last.y ? first : last], border);
    height =
      (x, z) => first.y +
      ((last.y -
      first.y) *
      ((x -
      first.x) * dx +
      (z -
      first.z) * dz)) / square;
  } else if (shape.length > 2) {
    const normal: Vector = shape.reduce<Vector>(
      (sum, corner, index) =>
        V.add(
          sum,
          V.cross(
            V.subtract(corner, first),
            V.subtract(shape[(index + 1) % shape.length]!, first),
          ),
        ),
      { x: 0, y: 0, z: 0 },
    );
    if (Math.abs(normal.y) <= UPRIGHT * V.length(normal))
      return shape.flatMap((corner, index) => cutShape([shape.at(index - 1)!, corner], border));
    height =
      (x, z) => first.y -
      (normal.x * (x -
      first.x) +
      normal.z * (z -
      first.z)) / normal.y;
  }

  const middle: Vector = V.mean(border);
  const shared = Crossings.intersectConvexPolygons(
    shape.map(({ x, z }) => [x, z] as const),
    border.map((corner) => {
      const { x, z }: Vector = V.addScaled(
        corner,
        V.subtract(corner, middle),
        ROUNDING,
      );
      return [x, z] as const;
    }),
  );
  return shared.success
    ? shared.value.map(([x, z]) => ({ x, y: height(x, z), z }))
    : [];
}

/** Share of a face's normal along the height below which the face stands upright. */
const UPRIGHT: number = 1e-6;
