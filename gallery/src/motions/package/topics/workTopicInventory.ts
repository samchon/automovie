import { AutoMovieMotionHumanOffice as Office } from "@automovie/motions";

import { bindMotionTemplate } from "../bindMotionTemplate";
import type { MotionInventory } from "../MotionInventory";

/** Offices, trades, crafts, rites and personal habits. */
export const workTopicInventory = {
  names: {
    AutoMovieMotionHumanOffice: {
      openCloseLaptop: "openCloseLaptop",
      mouseAndKeyboardWorkflow: "mouseAndKeyboardWorkflow",
      sketchAndFlipNotebook: "sketchAndFlipNotebook",
      whiteboardPresentAndErase: "whiteboardPresentAndErase",
      readDocumentOrBook: "readDocumentOrBook",
      zipAndSlingBag: "zipAndSlingBag",
      deskPaperworkAndStamp: "deskPaperworkAndStamp",
    },
  },
  presets: [
    bindMotionTemplate("office", "openLaptop", Office.openCloseLaptop, "AutoMovieMotionHumanOffice.openCloseLaptop", { move: Office.LIDS.open }),
    bindMotionTemplate("office", "closeLaptop", Office.openCloseLaptop, "AutoMovieMotionHumanOffice.openCloseLaptop", { move: Office.LIDS.close }),
    bindMotionTemplate("office", "writeLines", Office.sketchAndFlipNotebook, "AutoMovieMotionHumanOffice.sketchAndFlipNotebook", Office.MARKS.writeLines),
    bindMotionTemplate("office", "sketch", Office.sketchAndFlipNotebook, "AutoMovieMotionHumanOffice.sketchAndFlipNotebook", Office.MARKS.sketch),
    bindMotionTemplate("office", "sign", Office.sketchAndFlipNotebook, "AutoMovieMotionHumanOffice.sketchAndFlipNotebook", Office.MARKS.sign),
  ],
} as const satisfies MotionInventory.ITopic;
