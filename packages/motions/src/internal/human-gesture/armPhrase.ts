import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { selectArmPhraseHands } from "./selectArmPhraseHands";
import { planArmPhrase } from "./planArmPhrase";

export const armPhrase: {
  selectHands: typeof selectArmPhraseHands;
  name: string;
  interrupts: IAutoMovieMotionHumanActionLaw["interrupts"];
  overlay: boolean;
  plan: typeof planArmPhrase;
} = {
  selectHands: selectArmPhraseHands,
  name: "armPhrase",
  interrupts: {
    any: [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  },
  overlay: true,
  plan: planArmPhrase,
};
