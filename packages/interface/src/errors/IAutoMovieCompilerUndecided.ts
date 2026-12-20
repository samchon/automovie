/** Neither a proof nor a witnessed violation was available. */
export interface IAutoMovieCompilerUndecided {
  readonly type: "undecided";

  /** Geometry for which the test lacked evidence. */
  readonly representation: "proxy" | "display" | "decoded";

  /** Missing bound, evidence or other stopping condition. */
  readonly reason: string;
}
