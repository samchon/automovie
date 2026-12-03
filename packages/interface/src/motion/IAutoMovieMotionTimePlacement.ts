/** Maps local seconds to parent seconds as `offset + scale * local`. */
export interface IAutoMovieMotionTimePlacement {
  readonly offset: number;
  readonly scale: number;
}
