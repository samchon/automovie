/**
 * Read one physical outcome supplied by the enclosing call. The reader
 * retains the producing occurrence's prepared support and diagnostics.
 * A refusal is a result and can select a recovery arm in this scope.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionReceive {
  /** The operation to lower. */
  readonly type: "receive";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Local parameter bound to an earlier result of this kind. */
  readonly input: string;

  /** Native result kind, including the law's refusal policy. */
  readonly kind: "leggedMove" | "ackermannDrive" | "flightImpact";
}
