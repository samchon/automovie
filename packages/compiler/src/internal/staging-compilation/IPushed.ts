import type { IAutoMovieVector3 } from "@automovie/interface";

/** What a strike has to give so that the struck body leaves as it is stated. */
export interface IPushed {
  /** The push on the struck body in the world, newton seconds. */
  readonly push: IAutoMovieVector3;

  /** Unit normal from the striking side to the struck one in the world, along which it can give that. */
  readonly normal: IAutoMovieVector3;

  /** Where the push acts on the struck body, metres in the world. */
  readonly at: IAutoMovieVector3;

  /** Kilograms of the struck body. */
  readonly mass: number;

  /** Speed of its centre of mass afterwards, metres per second. */
  readonly linear: IAutoMovieVector3;

  /** Its turning speed afterwards, degrees per second, or `null` when nothing states it. */
  readonly angular: IAutoMovieVector3 | null;

  /** Greatest error of that speed, metres per second. */
  readonly tolerance: number;
}
