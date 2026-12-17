/** Forward a named caller input to a nested definition. */
export interface IAutoMovieMotionInputArgument {
  /** Forward the binding without observing it. */
  readonly type: "input";

  /** Name in the calling scope. */
  readonly source: string;

  /** Local parameter name in the called scope. */
  readonly target: string;
}
