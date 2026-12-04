import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";

import type { Aim } from "./Aim";

/** Read a hoof target from its trajectory state and phase share. */
export type Target = (
  state: AutoMovieArchetypeTrajectory.IState,
  amount: number,
  share?: number,
) => Aim;
