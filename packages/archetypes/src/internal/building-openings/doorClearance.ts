import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { sum } from "../authored-measures/sum";
import type { DoorDrawDimension } from "./DoorDrawDimension";

/**
 * Clear width that a leaf turned by `swing` leaves in the opening it fills when shut.
 *
 * Its hinge lies at the edge, on the face it opens toward. From the hinge the far corner
 * reaches `width * cos` and the back edge adds `thickness * sin`, and the passage lies past
 * both. It is zero while the leaf still crosses the whole opening.
 */
export function doorClearance(): IAutoMovieModelDeclaration.IArithmetic<DoorDrawDimension> {
  return {
    operator: "max",
    left: 0,
    right: difference<DoorDrawDimension>(
      quantity("width"),
      sum<DoorDrawDimension>(
        { operator: "max", left: 0, right: projected<DoorDrawDimension>("width", "swing") },
        {
          operator: "*",
          left: quantity("thickness"),
          right: { function: "sin", of: quantity("swing") },
        },
      ),
    ),
  };
}
