import type { IFault } from "./IFault";
import type { IPartFaults } from "./IPartFaults";

/** The answer to one requirement over a time. */
export interface IFaults {
  /** Where it does not hold, in order of time. */
  readonly faults: readonly IFault[];

  /** What is missing to tell whether it holds elsewhere, or `null` when it does. */
  readonly missing: string | null;

  /** The answers over its parts, rising, for the next look. Absent, the time counts as a whole. */
  readonly parts?: readonly IPartFaults[];
}
