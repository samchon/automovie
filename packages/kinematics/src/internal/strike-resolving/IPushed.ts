import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a strike has to give so that the struck body leaves as it is stated. */
export interface IPushed {
  /** The goals that state each component, absent for a start or a later destination. */
  readonly travelGoal?: number;
  readonly turnGoal?: number;

  /** The push on the struck body in the world, newton seconds. */
  readonly push: IAutoMovieVector3;

  /** Unit direction of the push in the world, or null when no direction is asked. */
  readonly normal: IAutoMovieVector3 | null;

  /** Where the push acts on the struck body, metres in the world. */
  readonly at: IAutoMovieVector3;

  /** Kilograms of the struck body. */
  readonly mass: number;

  /** Its turning speed afterwards, degrees per second, or `null` when nothing states it. */
  readonly angular: IAutoMovieVector3 | null;

  /** Greatest speed error in metres per second, or null when the impact decides the speed. */
  readonly tolerance: number | null;

  /** Greatest error of the turning speed that it gives, degrees per second. */
  readonly turnTolerance: number;
}
