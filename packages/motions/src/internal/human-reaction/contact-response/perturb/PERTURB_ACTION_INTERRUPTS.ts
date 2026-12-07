import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: a perturbation flows into a guard or a knockdown, as a
 * stagger does.
 */
export const PERTURB_ACTION_INTERRUPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "guard", window: "fromStroke", blend: "smooth" },
      { target: "knockdown", window: "anytime", blend: "quick" },
    ],
  });
