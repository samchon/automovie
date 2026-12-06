import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

import type { QuadrupedHoofTrackAim } from "./QuadrupedHoofTrackAim";

/** Read a hoof target from its trajectory state and phase share. */
export type QuadrupedHoofTrackTarget = (
  state: AutoMovieArchetypeTrajectory.IState,
  amount: number,
  share?: number,
) => QuadrupedHoofTrackAim;
