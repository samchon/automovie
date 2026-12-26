import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import { prepareBearingMeasure } from "./prepareBearingMeasure";

/**
 * Compare the played movement of some bodies, with all that they carry, with what their contacts
 * can bear at one second.
 *
 * @param resolution Metres to which the reserve is found.
 * @param loads Whether the force of each contact is asked.
 */
export function measureBearing(
  context: IMeasureContext,
  bodies: Iterable<number>,
  second: number,
  side: AutoMovieCompilerSide,
  resolution: number,
  loads: boolean,
): IBearing | IMeasureOpen {
  return prepareBearingMeasure(context).bearing(
    bodies,
    second,
    side,
    resolution,
    loads,
  );
}
