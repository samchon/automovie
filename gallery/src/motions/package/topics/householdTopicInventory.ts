import { AutoMovieMotionHumanKitchen as Kitchen } from "@automovie/motions";

import { bindMotionTemplate } from "../bindMotionTemplate";
import type { MotionInventory } from "../MotionInventory";

/** Cooking, dining, housework, animal care and doors. */
export const householdTopicInventory = {
  names: {
    AutoMovieMotionHumanKitchen: {
      diceAndMince: "diceAndMince",
      peelAndGrate: "peelAndGrate",
      kneadAndRollDough: "kneadAndRollDough",
      sauteAndFlipPan: "sauteAndFlipPan",
      tasteAndPlate: "tasteAndPlate",
    },
    AutoMovieMotionHumanDining: { sipHotDrinkAndBlow: "sipHotDrinkAndBlow", eatAndChewBite: "eatAndChewBite" },
    AutoMovieMotionHumanAccess: { unlockKnockAndRing: "unlockKnockAndRing" },
  },
  presets: [
    bindMotionTemplate("kitchen", "rockDice", Kitchen.diceAndMince, "AutoMovieMotionHumanKitchen.diceAndMince", { cut: Kitchen.CUTS.rockDice }),
    bindMotionTemplate("kitchen", "pushCut", Kitchen.diceAndMince, "AutoMovieMotionHumanKitchen.diceAndMince", { cut: Kitchen.CUTS.pushCut }),
    bindMotionTemplate("kitchen", "mince", Kitchen.diceAndMince, "AutoMovieMotionHumanKitchen.diceAndMince", { cut: Kitchen.CUTS.mince }),
    bindMotionTemplate("kitchen", "flipPan", Kitchen.sauteAndFlipPan, "AutoMovieMotionHumanKitchen.sauteAndFlipPan", { mode: "flip", toss: Kitchen.FLIP }),
  ],
} as const satisfies MotionInventory.ITopic;
