import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { JUMP_BLEND } from "./JUMP_BLEND";

/**
 * Cancel table: once landed and settled, a jump gives way to standing or
 * walking.
 */
export const JUMP_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: "settled", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: JUMP_BLEND,
    },
  ],
  walk: [
    {
      window: { start: "settled", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: JUMP_BLEND,
    },
  ],
};
