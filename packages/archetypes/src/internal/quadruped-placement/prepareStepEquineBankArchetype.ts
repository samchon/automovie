import { AutoMovieArchetypeEquineBank } from "../../animals/equine/AutoMovieArchetypeEquineBank";
import { prepareShareEquineBankArchetype } from "../equine-body-placement/prepareShareEquineBankArchetype";
import type { IQuadrupedRidePoseGoal } from "./IQuadrupedRidePoseGoal";

/**
 * A fore hoof's goal while the horse slides: its gait's own step, swung `STEP`
 * higher and folded `STEP` more, stepping down the steep face to steer.
 */
export function prepareStepEquineBankArchetype(
  windows: readonly AutoMovieArchetypeEquineBank.IWindow[],
): (t: number, goal: IQuadrupedRidePoseGoal) => IQuadrupedRidePoseGoal {
  const share: (t: number) => number = prepareShareEquineBankArchetype(windows);
  return (t: number, goal: IQuadrupedRidePoseGoal): IQuadrupedRidePoseGoal => {
    const amount: number = share(t);
    return amount === 0
      ? goal
      : {
          ...goal,
          lift: goal.lift * (1 + AutoMovieArchetypeEquineBank.STEP * amount),
          fold: goal.fold * (1 + AutoMovieArchetypeEquineBank.STEP * amount),
        };
  };
}
