import type { IAutoMovieDrawingLine } from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { DRAWING_ROLES } from "./DRAWING_ROLES";
import { compareDrawingPoints } from "./compareDrawingPoints";

/*
 * Canonical stroke order: role precedence, layer, owner, then points.
 */
export function compareLines(
  left: IAutoMovieDrawingLine,
  right: IAutoMovieDrawingLine,
): number {
  return (
    DRAWING_ROLES.indexOf(left.role) -
      DRAWING_ROLES.indexOf(right.role) ||
    compareCodeUnits(left.layer, right.layer) ||
    compareCodeUnits(left.owner, right.owner) ||
    compareDrawingPoints(left.from, right.from) ||
    compareDrawingPoints(left.to, right.to)
  );
}
