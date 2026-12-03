import type { IAutoMovieProjectileState } from "./IAutoMovieProjectileState";

/** The actual fixed Hermite interval containing a projectile query. */
export interface IAutoMovieProjectileDragInterval {
  /** First actual knot second. */
  start: number;
  /** Next actual knot second. */
  end: number;
  /** Position and velocity at the first knot. */
  startState: IAutoMovieProjectileState;
  /** Position and velocity at the next knot. */
  endState: IAutoMovieProjectileState;
}
