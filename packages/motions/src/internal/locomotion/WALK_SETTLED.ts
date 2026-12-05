import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

import { WALK_BLEND } from "./WALK_BLEND";

/**
 * The cut a standing action makes into a walk: only once both feet are down.
 */
export const WALK_SETTLED: readonly IAutoMovieMotionHumanInterruptRow[] = [
  {
    window: { start: "lastFootfall", end: 1 },
    kind: "inertialize",
    entry: 0,
    blend: WALK_BLEND,
  },
];
