import type {
  IAutoMovieModelShape,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

/** The weight that gives a shape its open size, or none where every size is stated. */
export function sizingWeight(
  shape: IAutoMovieModelShape,
): IAutoMovieModelShapeStrut.IWeight | undefined {
  if (shape.type === "extrusion") return shape.weight;
  return shape.type === "strut" && typeof shape.radius === "object"
    ? shape.radius
    : undefined;
}
