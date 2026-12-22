import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IGoalContext } from "../human-goals/IGoalContext";

/** A hand that leaves where the body has it, works somewhere and comes back. */
export interface IHandVisit {
  readonly context: Pick<IGoalContext, "base" | "traceEntry" | "grip" | "terminal">;
  readonly row: Pick<Reader.IAction, "performer" | "action" | "interval">;
  readonly side: AutoMovieHumanSide;
  /** Film seconds: when the hand sets out, arrives, lets go and is back, null for a hand that stays. */
  readonly start: number;
  readonly arrival: number;
  readonly release: number;
  readonly back: number | null;
  /** The prop in the hand, for a tool. */
  readonly held?: string;
  /** What the hand touches with, in the hand bone. */
  readonly contact: IAutoMovieVector3;
  readonly limits?: IAutoMovieHumanLimbGoal["limits"];
  /** How the hand may still move where it works, in the hand bone. */
  readonly free: readonly IBodyFreedom.IMotion[];
  /**
   * The straight way onto the place and off it: where the hand stands before it,
   * in the hand bone as it is at the place. Without one the hand comes from where it is.
   */
  readonly passage?: IAutoMovieVector3;
  /** What carries the place, for a place on a body. */
  on?(instant: Reader.IInstant): IBodyMount | null;
  /** Where the elbow points, the elbow of the body beneath when absent. */
  bend?(instant: Reader.IInstant, owner: Reader.ISubject, wrist: IAutoMovieRigidTransform): IAutoMovieVector3;
  /** The hand bone in the world while it works, null where nothing can be read. */
  place(instant: Reader.IInstant, owner: Reader.ISubject): IAutoMovieRigidTransform | null;
}
