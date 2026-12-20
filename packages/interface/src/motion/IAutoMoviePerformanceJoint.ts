/** An articulated joint frame. */
export interface IAutoMoviePerformanceJoint {
  readonly type: "joint";
  readonly performer: string;
  readonly path: readonly [string, ...string[]];
  readonly feature?: never;
}
