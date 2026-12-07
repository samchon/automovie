import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../authoring";

/** Stand can take over when the throwing arm begins recovery. */
export const DARTS_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "stand", window: "fromRelax", blend: "smooth" }],
  });
