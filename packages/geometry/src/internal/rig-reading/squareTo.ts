import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";

/** The part of a direction square to a unit one, of length 1. `null` when both run along each other. */
export function squareTo(
  direction: IAutoMovieVector3,
  unit: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const part: IAutoMovieVector3 = V.addScaled(
    direction,
    unit,
    -V.dot(direction, unit),
  );
  const length: number = V.length(part);
  return length > UNIT_TOLERANCE ? V.scale(part, 1 / length) : null;
}
