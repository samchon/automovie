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
  /** Film seconds: when the hand sets out, arrives, lets go and is back, null for a hand that stays with its place. */
  readonly start: number;
  readonly arrival: number;
  readonly release: number;
  readonly back: number | null;
  /** The hand bone in the world at the start, where a goal of this same pass has brought it there. */
  readonly entered?: IAutoMovieRigidTransform;
  /** The prop in the hand, for a tool. */
  readonly held?: string;
  /** What the hand touches with, in the hand bone. */
  contact(instant: Reader.IInstant): IAutoMovieVector3;
  readonly limits?: IAutoMovieHumanLimbGoal["limits"];
  /** How the hand may still move where it works, in the hand bone, and how far it may at an instant. */
  free(instant: Reader.IInstant): Pick<IBodyFreedom, "share" | "motions">;
  /** The instants between arrival and release at which the place stops or starts to move. */
  readonly stops?: readonly number[];
  /**
   * The straight way onto the place and off it: where the hand stands before it,
   * in the hand bone as it is at the place. Without one the hand comes from where it is.
   */
  readonly passage?: IAutoMovieVector3;
  /** What carries the place, for a place on a body. */
  on?(instant: Reader.IInstant): IBodyMount | null;
  /** Where the elbow points, the elbow of the body beneath when absent or null. */
  bend?(instant: Reader.IInstant, owner: Reader.ISubject, wrist: IAutoMovieRigidTransform): IAutoMovieVector3 | null;
  /** The hand bone in the world while it works, null where nothing can be read. */
  place(instant: Reader.IInstant, owner: Reader.ISubject): IAutoMovieRigidTransform | null;
}
