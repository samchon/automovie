import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHandPlace } from "../../gesture/IHandPlace";
import { handPlace } from "../../gesture/handPlace";
import type { IExerciseMove } from "../IExerciseMove";

/** Both hands at mirrored places, such as on one bar. */
export function bothHandsAt(
  surface: IExerciseMove.IHand["surface"],
  place: (side: AutoMovieHumanSide) => IHandPlace,
): IExerciseMove.Places {
  const hand = (side: AutoMovieHumanSide): IExerciseMove.IHand =>
    ({ surface, at: handPlace(side, place(side), surface) });
  return () => ({ left: hand("left"), right: hand("right") });
}
