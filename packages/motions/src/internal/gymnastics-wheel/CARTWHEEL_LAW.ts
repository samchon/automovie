import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCartwheel,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { planCartwheel } from "./planCartwheel";

/**
 * The action's name.
 */
const name: AutoMovieMotionHumanActionKey = "cartwheel";

/**
 * Cancel table: from the end, into standing or walking.
 */
const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
    ],
  });

/** The shared law of the mirrored cartwheel and capoeira rows. */
export const CARTWHEEL_LAW: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCartwheel.IParams> = {
  name,
  interrupts,
  plan: planCartwheel,
};
