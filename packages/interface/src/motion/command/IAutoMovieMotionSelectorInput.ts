/** The label selecting an alternative at binding time. */
export interface IAutoMovieMotionSelectorInput {
  /** The input category. */
  readonly type: "selector";

  /** Name in the binding environment. */
  readonly name: string;

  /** A label in the declared domain. */
  readonly value: string;
}
