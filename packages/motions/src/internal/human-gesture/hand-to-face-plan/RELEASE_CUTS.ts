import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

export const RELEASE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: "release", end: 1 }, blend: "smooth" },
      { target: "walk", window: { start: "release", end: 1 }, blend: "smooth" },
      {
        target: "gesture",
        window: { start: "release", end: 1 },
        blend: "smooth",
      },
      {
        target: "putDown",
        window: { start: "release", end: 1 },
        blend: "smooth",
      },
    ],
  });
