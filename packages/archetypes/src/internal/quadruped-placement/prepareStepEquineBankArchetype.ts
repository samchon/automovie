import type { IGoal } from "./QuadrupedRidePose";

import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";

export function prepareStepEquineBankArchetype(
  windows: readonly AutoMovieArchetypeEquineBank.IWindow[],
): (t: number, goal: IGoal) => IGoal {
  const share: (t: number) => number = AutoMovieArchetypeEquineBank.prepareShare(windows);
  return (t: number, goal: IGoal): IGoal => {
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
