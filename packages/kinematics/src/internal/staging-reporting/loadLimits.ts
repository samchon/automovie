import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { keepBearings } from "../motion-measuring/keepBearings";
import type { IAskedLimit } from "./IAskedLimit";
import type { prepareLoads } from "./prepareLoads";

/**
 * Force-bearing site loads and joint-effort torque limits require excluded mass/equilibrium
 * dynamics and are not evaluated in Kinematics.
 */
export function loadLimits(
  _context: IMeasureContext,
  _number: number,
  _stated: readonly IAutoMovieMotionInterval[],
  _effort: boolean,
  _measure?: ReturnType<typeof keepBearings>,
  _loads?: ReturnType<typeof prepareLoads>,
): readonly IAskedLimit[] {
  return [];
}
