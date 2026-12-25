import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time in which the curves of a body differ between two movements. */
export interface IPieceChange {
  /** Its seconds, with both borders. */
  readonly interval: IAutoMovieMotionInterval;

  /** Whether its root moves otherwise. Else only its joints do. */
  readonly root: boolean;
}
