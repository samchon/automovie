import type { IMotionMarginBase } from "./IMotionMarginBase";

/** A margin whose change is bounded by how far its parts can travel. */
export interface IMotionMarginTravel<State> extends IMotionMarginBase<State> {
  type: "travel";

  /**
   * The greatest change of the margin between the state's second and any second
   * of a closed span that holds it, never below the true one. A shorter span
   * never has a greater bound. Infinity states that none is known.
   */
  travel: (state: State, start: number, end: number) => number;
}
