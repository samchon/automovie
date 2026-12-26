import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a strike has to give so that the struck body leaves as it is stated. */
export interface IPushed {
  /** The push on the struck body in the world, newton seconds. */
  readonly push: IAutoMovieVector3;

  /** Unit direction of the push in the world, or null for an explicit unchanged speed. */
  readonly normal: IAutoMovieVector3 | null;

  /** Where the push acts on the struck body, metres in the world. */
  readonly at: IAutoMovieVector3;

  /** Kilograms of the struck body. */
  readonly mass: number;

  /** Its turning speed afterwards, degrees per second, or `null` when nothing states it. */
  readonly angular: IAutoMovieVector3 | null;

  /** Greatest error of the speed that it gives, metres per second. */
  readonly tolerance: number;

  /** Greatest error of the turning speed that it gives, degrees per second. */
  readonly turnTolerance: number;
}
