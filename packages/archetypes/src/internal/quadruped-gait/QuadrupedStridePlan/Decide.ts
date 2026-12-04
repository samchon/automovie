import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";

import type { IStride } from "./IStride";

/**
 * Choose the next stride from the route state at its decision and the stride
 * before it.
 */
export type Decide = (
  state: AutoMovieArchetypeTrajectory.IState,
  from: IStride,
) => IStride;
