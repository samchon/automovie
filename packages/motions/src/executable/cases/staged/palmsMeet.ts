import type { IAutoMovieFrameReference } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Two palms on each other, as frames that agree.
 *
 * @param fingers Where the fingers of the other palm point, seen from the first one: `against` them,
 *   as in a handshake, or `along` them, as in a high five.
 * @param degrees How far they may tilt on each other. 20 when absent.
 */
export function palmsMeet(a: IAutoMovieFrameReference, b: IAutoMovieFrameReference, fingers: "against" | "along" = "against", degrees: number = 20): IAutoMovieMotionJoin {
  return { a, b: shifted(b, undefined, fingers === "against" ? { x: 1, y: 0, z: 0, w: 0 } : { x: 0, y: 0, z: 1, w: 0 }), hold: tilted(degrees) };
}
