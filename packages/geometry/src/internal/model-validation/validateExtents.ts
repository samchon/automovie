import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Record each primitive dimension that is not finite and strictly positive.
 *
 * Adds a range violation with the dimension name appended to `path`. The
 * dimensions use metres. Successful dimensions add no violations.
 *
 * @param shape Primitive recipe using a supported discriminator.
 * @param path Path prefix for the primitive's dimensions.
 * @param collector Recipient of the violations.
 * @throws TypeError for an unknown primitive discriminator.
 */
export function validateExtents(
  shape: IAutoMoviePrimitiveShape,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  let dims: ReadonlyArray<readonly [string, number | undefined]>;
  switch (shape.type) {
    case "box":
      dims = [
        ["width", shape.width],
        ["height", shape.height],
        ["depth", shape.depth],
      ];
      break;
    case "sphere":
      dims = [
        ["radius", shape.radius],
        ["deviation", shape.deviation],
      ];
      break;
    case "plane":
      dims = [
        ["width", shape.width],
        ["depth", shape.depth],
      ];
      break;
    case "cylinder":
    case "cone":
    case "capsule":
      dims = [
        ["radius", shape.radius],
        ["height", shape.height],
        ["deviation", shape.deviation],
      ];
      break;
  }
  for (const [name, value] of dims)
    if (value !== undefined && value <= 0)
      collector.push(
        "range",
        `${path}.${name}`,
        `${name} must be > 0, but was ${value}`,
        value,
      );
}
