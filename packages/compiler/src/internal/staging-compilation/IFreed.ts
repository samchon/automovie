import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

/** A body at the second at which nothing leads it any more. */
export interface IFreed {
  /** The state of its root, from which it moves by itself. */
  readonly state: AutoMoviePhysicsLooseSimulation.IState;

  /** What the group that has led it loses at that second. */
  readonly taken: IFreed.ITaken;
}
export namespace IFreed {
  /** The part of a common mass that goes with a body. */
  export interface ITaken {
    /** Kilograms. */
    readonly mass: number;

    /** Its momentum, kilogram metres per second. */
    readonly momentum: IAutoMovieVector3;

    /** Its angular momentum about its own centre of mass, kg m squared per second. */
    readonly angular: IAutoMovieVector3;
  }
}
