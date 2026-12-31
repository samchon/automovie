import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point =
  | readonly [Measure, Measure, Measure]
  | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

function isPointTuple(
  point: Point,
): point is readonly [Measure, Measure, Measure] {
  return Array.isArray(point);
}

/** Turn one authored point tuple or vector into its bound vector declaration. */
export function pullPointOf(
  point: Point,
): IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string> {
  return isPointTuple(point)
    ? { x: point[0], y: point[1], z: point[2] }
    : point;
}
