import type { IAutoMovieVector3 } from "@automovie/interface";

import { countCrabWalkCycles } from "./countCrabWalkCycles";

/** Count whole strides from the entry-local XZ displacement in metres. */
export function measureCrabWalkCycleCount(
  to: IAutoMovieVector3,
  stature: number,
): number {
  return countCrabWalkCycles(Math.hypot(to.x, to.z), stature);
}
