import type {
  IAutoMovieMotionHumanCut,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/** Cut into standing, putting down or handing over at the last footfall. */
export const CARRY_INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: (["stand", "putDown", "handOver"] as const).map(
      (target): IAutoMovieMotionHumanCut.IRow => ({
        target,
        window: { start: "lastFootfall", end: 1 },
        blend: 0.3,
      }),
    ),
  });
