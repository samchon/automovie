import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { HumanSeating } from "../../compose/locomotion/HumanSeating";

/** The seating transition table and the plan read by dependent compositions. */
export namespace sit {
  /** A seated support takes over at commit, after which rising leaves it. */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: 0, end: "commit" },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    rise: [
      {
        window: { start: "seatContact", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    shift: [
      { window: { start: "seated", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  /** The prepared support plan a dependent composition places in its frame. */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    return HumanSeating.prepare(context);
  }
}
