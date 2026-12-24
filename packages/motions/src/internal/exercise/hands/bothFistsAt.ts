import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import type { IHandPlace } from "../../gesture/IHandPlace";
import { handPlace } from "../../gesture/handPlace";
import type { IExerciseMove } from "../IExerciseMove";

/** One place for the working fist and one for the fist drawn back to the hip. */
export function bothFistsAt(
  working: (side: AutoMovieHumanSide) => IHandPlace,
  other: IHandPlace,
): IExerciseMove.Places {
  return (side) => {
    const opposite: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    return {
      [side]: { surface: "fist", at: handPlace(side, working(side), "fist") },
      [opposite]: { surface: "fist", at: handPlace(opposite, other, "fist") },
    };
  };
}
