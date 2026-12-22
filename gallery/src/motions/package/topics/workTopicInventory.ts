import {
  AutoMovieMotionHumanOffice as Office,
  AutoMovieMotionHumanOutdoor as Outdoor,
  AutoMovieMotionHumanService as Service,
  AutoMovieMotionHumanTech as Tech,
} from "@automovie/motions";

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
    AutoMovieMotionHumanTech: {
      phoneCallToEar: "phoneCallToEar",
      earbudsAndHeadphones: "earbudsAndHeadphones",
    },
    AutoMovieMotionHumanLogistics: { unboxAndPackBox: "unboxAndPackBox" },
    AutoMovieMotionHumanOutdoor: { gardenDigAndPlant: "gardenDigAndPlant", fishingCastAndReel: "fishingCastAndReel" },
    AutoMovieMotionHumanService: {
      scanAndBagCheckout: "scanAndBagCheckout",
      paymentAndReceiptExchange: "paymentAndReceiptExchange",
      serveTrayAndTable: "serveTrayAndTable",
      baristaAndBartend: "baristaAndBartend",
    },
  },
  presets: [
    bindMotionTemplate("office", "openLaptop", Office.openCloseLaptop, "AutoMovieMotionHumanOffice.openCloseLaptop", { move: Office.LIDS.open }),
    bindMotionTemplate("office", "closeLaptop", Office.openCloseLaptop, "AutoMovieMotionHumanOffice.openCloseLaptop", { move: Office.LIDS.close }),
    bindMotionTemplate("office", "writeLines", Office.sketchAndFlipNotebook, "AutoMovieMotionHumanOffice.sketchAndFlipNotebook", Office.MARKS.writeLines),
    bindMotionTemplate("office", "sketch", Office.sketchAndFlipNotebook, "AutoMovieMotionHumanOffice.sketchAndFlipNotebook", Office.MARKS.sketch),
    bindMotionTemplate("office", "sign", Office.sketchAndFlipNotebook, "AutoMovieMotionHumanOffice.sketchAndFlipNotebook", Office.MARKS.sign),
    bindMotionTemplate("tech", "callAtEar", Tech.phoneCallToEar, "AutoMovieMotionHumanTech.phoneCallToEar", { along: Tech.ALONG.mouth }),
    bindMotionTemplate("tech", "callOnShoulder", Tech.phoneCallToEar, "AutoMovieMotionHumanTech.phoneCallToEar", { along: Tech.ALONG.shoulder }),
    bindMotionTemplate("service", "trayHigh", Service.serveTrayAndTable, "AutoMovieMotionHumanService.serveTrayAndTable", { carry: Service.CARRY.high }),
    bindMotionTemplate("service", "trayLow", Service.serveTrayAndTable, "AutoMovieMotionHumanService.serveTrayAndTable", { carry: Service.CARRY.low }),
    bindMotionTemplate("outdoor", "castOverhead", Outdoor.fishingCastAndReel, "AutoMovieMotionHumanOutdoor.fishingCastAndReel", { type: "cast", swing: Outdoor.SWINGS.overhead }),
    bindMotionTemplate("outdoor", "castSidearm", Outdoor.fishingCastAndReel, "AutoMovieMotionHumanOutdoor.fishingCastAndReel", { type: "cast", swing: Outdoor.SWINGS.sidearm }),
  ],
} as const satisfies MotionInventory.ITopic;
