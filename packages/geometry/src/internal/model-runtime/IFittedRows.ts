import type { IJointLaw } from "../articulated-rig/IJointLaw";

/** The rows that two joints can follow. */
export interface IFittedRows {
  readonly rows: readonly IJointLaw.IRow[];

  /** The leader where the rows end elsewhere than its range, and the follower where they go past its stops. */
  readonly faults: readonly ("leader" | "follower")[];
}
