import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";

import type { Aim } from "./Aim";

export type Target = (
  state: AutoMovieArchetypeTrajectory.IState,
  amount: number,
  share?: number,
) => Aim;
