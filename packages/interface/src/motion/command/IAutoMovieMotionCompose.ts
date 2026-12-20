import type { IAutoMovieMotionHumanComposition } from "./IAutoMovieMotionHumanComposition";

/** Prepare a human composition at the selected occurrence. */
export interface IAutoMovieMotionCompose {
  /** The operation to lower. */
  readonly type: "compose";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Name of the action context and its bindings. */
  readonly input: string;

  /** Ordered body commands sharing one clock. */
  readonly law: IAutoMovieMotionHumanComposition<string, string>;
}
