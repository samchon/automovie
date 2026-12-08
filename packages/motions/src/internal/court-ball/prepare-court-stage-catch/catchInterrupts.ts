import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import {
  AutoMovieMotionHumanCut,
} from "../../../authoring/AutoMovieMotionHumanCut";

export function catchInterrupts(
  blend?: number,
): IAutoMovieMotionHumanPrepared["interrupts"] {
  const transition: { blend?: number } = blend === undefined ? {} : { blend };
  return AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "ballSport",
        window: { start: "secured", end: 1 },
        ...transition,
      },
      {
        target: "throwObject",
        window: { start: "secured", end: 1 },
        ...transition,
      },
      {
        target: "stand",
        window: { start: "secured", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "secured", end: 1 },
        blend: "deliberate",
      },
    ],
  });
}
