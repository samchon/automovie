import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarIntersectionOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
  shape: readonly IAutoMovieVector3[],
  border: readonly IAutoMovieVector3[],
): readonly IAutoMovieVector3[] {
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(border);
  const expanded: readonly (readonly [number, number])[] = border.map((corner) => {
    const { x, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      corner,
      AutoMovieGeometryVector3.subtract(corner, middle),
      ROUNDING,
    );
    return [x, z] as const;
  });
  const clip = (
    points: readonly IAutoMovieVector3[],
    height: (x: number, z: number) => number,
  ): readonly IAutoMovieVector3[] => {
    const shared = AutoMovieGeometryPlanarIntersectionOperations.intersectConvexPolygons(
      points.map(({ x, z }) => [x, z] as const),
      expanded,
    );
    return shared.success
      ? shared.value.map(([x, z]) => ({ x, y: height(x, z), z }))
      : [];
  };
  const clipEdge = (a: IAutoMovieVector3, b: IAutoMovieVector3): readonly IAutoMovieVector3[] => {
    const [dx, dz]: readonly [number, number] = [b.x - a.x, b.z - a.z];
    const square: number = dx * dx + dz * dz;
    if (square === 0) {
      const low: IAutoMovieVector3 = a.y < b.y ? a : b;
      return clip([low], () => low.y);
    }
    return clip(
      [a, b],
      (x, z) => a.y + ((b.y - a.y) * ((x - a.x) * dx + (z - a.z) * dz)) / square,
    );
  };

  const [first, last]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [shape[0]!, shape.at(-1)!];
  if (shape.length === 1) return clip(shape, () => first.y);
  if (shape.length === 2) return clipEdge(first, last);
  const normal: IAutoMovieVector3 = shape.reduce<IAutoMovieVector3>(
    (sum, corner, index) =>
      AutoMovieGeometryVector3.add(
        sum,
        AutoMovieGeometryVector3.cross(
          AutoMovieGeometryVector3.subtract(corner, first),
          AutoMovieGeometryVector3.subtract(shape[(index + 1) % shape.length]!, first),
        ),
      ),
    { x: 0, y: 0, z: 0 },
  );
  if (Math.abs(normal.y) <= UPRIGHT * AutoMovieGeometryVector3.length(normal))
    return shape.flatMap((corner, index) => clipEdge(shape.at(index - 1)!, corner));
  return clip(
    shape,
    (x, z) =>
      first.y - (normal.x * (x - first.x) + normal.z * (z - first.z)) / normal.y,
  );
}

/** Share of a face's normal along the height below which the face stands upright. */
const UPRIGHT: number = 1e-6;
