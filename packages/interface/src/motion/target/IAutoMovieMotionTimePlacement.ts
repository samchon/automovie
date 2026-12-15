/** Maps local seconds to parent seconds as `offset + scale * local`. */
export interface IAutoMovieMotionTimePlacement {
  /** The parent second that local second 0 maps to. */
  readonly offset: number;

  /** Parent seconds per local second. */
  readonly scale: number;
}
