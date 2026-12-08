import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import {
  AutoMovieMotionHumanCut,
} from "../../../authoring/AutoMovieMotionHumanCut";

/** A catch can enter as a gesture or look ends during the approach. */
export const CATCH_ACCEPTS: IAutoMovieMotionHumanPrepared["accepts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "gesture", window: "anytime", blend: "quick" },
      { target: "look", window: "anytime", blend: "quick" },
    ],
  });
