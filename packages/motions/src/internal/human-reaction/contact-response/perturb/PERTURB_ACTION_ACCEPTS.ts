import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../../authoring/AutoMovieMotionHumanCut";

/**
 * A reaction interrupts whatever the body was doing, at any instant, as a
 * reflex.
 */
export const PERTURB_ACTION_ACCEPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "any", window: "anytime", blend: "reflex" }],
  });
