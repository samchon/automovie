import type { IMassProgram } from "./IMassProgram";

/** How the search for a joint movement ended. */
export interface IHeldSolution {
  /** `none` is proven for the last program, and `stalled` proves nothing. */
  readonly type: "solved" | "none" | "stalled";

  /** The unknowns, empty where it is not solved. */
  readonly values: readonly number[];

  /** The last program, for a refusal. */
  readonly program: IMassProgram;

  /** Planes that were laid at each control. */
  readonly laid: readonly ReadonlySet<readonly number[]>[];
}
