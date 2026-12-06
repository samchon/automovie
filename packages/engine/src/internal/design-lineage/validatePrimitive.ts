import type {
  IAutoMovieDesignPoint,
  IAutoMovieDesignSourceFrame,
  IAutoMovieObservedPrimitive,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/*
 * One primitive: its frame, and its points inside that frame's extent, and
 * non-blank literal text where its type carries text. The tagged type already
 * fixes each family's point count and whether it carries text.
 */
export function validatePrimitive(
  primitive: IAutoMovieObservedPrimitive,
  owner: IAutoMovieDesignSourceFrame | undefined,
  path: string,
  out: IAutoMovieViolationCollector,
): void {
  if (owner === undefined)
    out.push(
      "type",
      `${path}.frame`,
      `observed primitive frame "${primitive.frame}" does not resolve`,
      primitive.frame,
    );
  else
    primitive.points.forEach(
      (point: IAutoMovieDesignPoint, pointIndex: number): void => {
        for (const axis of ["x", "y"] as const) {
          // A mark outside the sheet it was read from was not on the sheet.
          // The check is here rather than in the frame because the frame
          // states its own extent honestly; it is the reading that has to stay
          // inside it.
          const coordinate: number = point[axis];
          const limit: number =
            axis === "x" ? owner.bounds.width : owner.bounds.height;
          if (coordinate < 0 || coordinate > limit)
            out.push(
              "range",
              `${path}.points[${pointIndex}].${axis}`,
              `observed point ${axis} must lie inside the ${owner.bounds.width}x${owner.bounds.height} extent of frame "${owner.id}", but was ${coordinate}`,
              coordinate,
            );
        }
      },
    );
  const type: IAutoMovieObservedPrimitive.Type = primitive.type;
  if (primitive.text !== null && primitive.text.trim() === "")
    out.push(
      "type",
      `${path}.text`,
      `a "${type}" primitive must carry the literal text it read`,
      primitive.text,
    );
}
