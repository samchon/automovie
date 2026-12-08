import type {
  IAutoMovieDrawing,
  IAutoMovieDrawingPoint,
} from "@automovie/interface";

/*
 * Every page point the drawing places, without building an array.
 */
export function* placedPoints(
  drawing: Pick<
    IAutoMovieDrawing,
    "lines" | "regions" | "openings" | "dimensions" | "annotations"
  >,
): Generator<IAutoMovieDrawingPoint, void, undefined> {
  for (const line of drawing.lines) {
    yield line.from;
    yield line.to;
  }
  for (const region of drawing.regions) yield* region.polygon;
  for (const mark of drawing.openings) yield* mark.polygon;
  for (const dimension of drawing.dimensions)
    if (dimension.status === "resolved") {
      yield dimension.from!;
      yield dimension.to!;
    }
  for (const annotation of drawing.annotations)
    if (annotation.status === "resolved") yield annotation.at!;
}
