import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type BarPoint =
  | readonly [Measure, Measure, Measure]
  | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

/** Read a local point tuple or vector as a bound vector in the bar's frame. */
export function pointOf(point: BarPoint): IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string> {
  if ("x" in point) return { x: point.x, y: point.y, z: point.z };
  return { x: point[0], y: point[1], z: point[2] };
}
