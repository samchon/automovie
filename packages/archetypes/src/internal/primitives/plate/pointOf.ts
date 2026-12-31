import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type PlatePoint =
  | readonly [Measure, Measure, Measure]
  | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

/** Read a local point tuple or vector as one bound vector. */
export function pointOf(
  point: PlatePoint,
): IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string> {
  if ("x" in point) return { x: point.x, y: point.y, z: point.z };
  return { x: point[0], y: point[1], z: point[2] };
}
