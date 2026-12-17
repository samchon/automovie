/** Keep the admitted kneeling stance on this clock. */
export interface IAutoMovieMotionHumanPartKneel {
  /** Native operation selected by the declaration. */
  readonly type: "kneel";

  /** Nothing: the entry decides the stance. */
  readonly props: Readonly<Record<string, never>>;
}
