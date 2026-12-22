import { AutoMovieMotionHumanOffice as Office } from "@automovie/motions";

import { bindMotionTemplate } from "../bindMotionTemplate";
import type { MotionInventory } from "../MotionInventory";

/** Offices, trades, crafts, rites and personal habits. */
export const workTopicInventory = {
  names: {
    AutoMovieMotionHumanOffice: { openCloseLaptop: "openCloseLaptop" },
  },
  presets: [
    bindMotionTemplate("office", "openLaptop", Office.openCloseLaptop, "AutoMovieMotionHumanOffice.openCloseLaptop", { move: Office.LIDS.open }),
    bindMotionTemplate("office", "closeLaptop", Office.openCloseLaptop, "AutoMovieMotionHumanOffice.openCloseLaptop", { move: Office.LIDS.close }),
  ],
} as const satisfies MotionInventory.ITopic;
