import type { IAutoMovieRoomVisibilityQuery } from "@automovie/interface";

import { roomVisibility } from "../internal/scene-visibility/roomVisibility";
import { evaluateConstraint } from "../internal/validation-diagnostics/evaluateConstraint";

/** Conservative visibility from declared rooms and sight lines. */
export namespace AutoMovieGeometryVisibility {
  /**
   * Hide the rooms that no straight line from the camera reaches through the
   * declared openings. Ambiguous placement keeps every room visible.
   */
  export function rooms(input: IAutoMovieRoomVisibilityQuery) {
    return evaluateConstraint("$input", () => roomVisibility(input));
  }
}
