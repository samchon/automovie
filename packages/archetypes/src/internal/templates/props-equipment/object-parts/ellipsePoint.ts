import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IObjectPart } from "./IObjectPart";
import { ellipsePoints } from "./ellipsePoints";

/**
 * A fitting on an ellipse, by the angle on the circle it is stretched from.
 * Bind the two offsets with the part that uses them.
 */
export function ellipsePoint(
  family: string,
  radiusX: IObjectPart.Measure,
  radiusY: IObjectPart.Measure,
  degrees: IObjectPart.Measure,
): {
  readonly x: IObjectPart.Measure;
  readonly y: IObjectPart.Measure;
  readonly bind: (part: IAutoMoviePartAssembly) => IAutoMoviePartAssembly;
} {
  const points = ellipsePoints(family);
  return { ...points.at("ellipse", radiusX, radiusY, degrees), bind: points.bind };
}
