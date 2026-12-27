import type { IAutoMoviePartAttachment } from "@automovie/interface";

import type { AutoMovieMotionControl } from "../../primitives/pose/AutoMovieMotionControl";
import { during } from "../statement/during";
import { stated } from "../statement/stated";

/**
 * Build one serializable half-open `[from, to)` port-to-port attachment interval between
 * two staged bodies.
 */
export function attachPart(
  input: AutoMovieMotionControl.IAttach,
): IAutoMoviePartAttachment {
  const { location, support, base, from, to } = input;
  return stated({
    location,
    during: during(from, to),
    support,
    base,
  });
}
