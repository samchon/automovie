import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

export function physicalShapeCore(
  shape: IAutoMoviePhysicalShape,
): IAutoMovieVector3[] {
  /*
   * A collider's core points, in its own frame: the points whose convex hull,
   * grown by the shape's rounding, is the shape. A hull's vertices and a box's
   * corners exactly, with no rounding; a sphere's centre and a capsule's axis
   * ends, grown by their radius. A projection or a hull of these bounds the
   * shape's flat-sided part, and the radius the rest.
   * Parameter shape: The collider.
   * Returns: The core points, in the shape's own frame.
   */
  if (shape.kind === "hull") return shape.points;
  if (shape.kind === "sphere") return [{ x: 0, y: 0, z: 0 }];
  if (shape.kind === "capsule")
    return [
      { x: 0, y: -shape.halfLength, z: 0 },
      { x: 0, y: shape.halfLength, z: 0 },
    ];
  const { x, y, z }: IAutoMovieVector3 = shape.halfExtents;
  return [-1, 1].flatMap((i: number): IAutoMovieVector3[] =>
    [-1, 1].flatMap((j: number): IAutoMovieVector3[] =>
      [-1, 1].map(
        (k: number): IAutoMovieVector3 => ({ x: i * x, y: j * y, z: k * z }),
      ),
    ),
  );
}
