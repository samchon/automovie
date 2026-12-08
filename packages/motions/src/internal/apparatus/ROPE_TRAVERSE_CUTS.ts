import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The cut from a settled rope hold into a traverse, keeping the grip. */
export const ROPE_TRAVERSE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "ropeTraverse",
        window: { start: "settle", end: 1 },
        keep: ["grip"],
      },
    ],
  });
