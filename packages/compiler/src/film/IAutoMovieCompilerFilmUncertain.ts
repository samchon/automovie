/** Earlier unresolved travel prevents a first-hit claim. */
export interface IAutoMovieCompilerFilmUncertain {
  readonly type: "uncertain";
  /** Unresolved fractions along the camera path. */
  readonly interval: readonly [start: number, end: number];
  readonly reason: string;
}
