import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IFloorStage } from "./IFloorStage";

/** What an action declares of a body on the floor, in the one form that the floor law reads. */
export interface IFloorScript {
  /** At least two, ordered by time. The first is the entry and states its root. */
  stages: readonly IFloorStage[];

  /** The height of the level surface that bears. */
  floor: number;
  support: Reader.IContact["support"];

  /** The prop that bears the body, when it does not lie on the ground. */
  counterpart?: string;

  /** Metres that a hand or a foot rises between two holds. The posture leads it when absent. */
  lift?: number;

  /** Film seconds in which the author lets the body lose its balance. */
  unbalanced?: readonly Reader.IAction["interval"][];
}
