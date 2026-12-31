import type { IJointLaw } from "../articulated-rig/IJointLaw";

/** Single-axis pose coupling derived from `statedRig.couplings` for `modelState` and `freedoms`. */
export interface IStatedPoseCoupling {
  readonly id: string;
  readonly leader: string;
  readonly reversible: false;
  readonly repeats?: true;
  readonly oneWay?: "greater" | "smaller";
  readonly pitch?: number;

  /** The leader only pushes: `rows` or `ratio` gives the place where the two touch. */
  readonly push?: true;

  /** The side of that place on which a push leaves its follower free. Every push states it. */
  readonly ahead?: "greater" | "smaller";

  /**
   * How far ahead a pushed follower may stand, over the same leader. Absent where the range
   * of the sum has no upper end.
   */
  readonly far?:
    | { readonly ratio: number; readonly offset: number }
    | { readonly rows: readonly IJointLaw.IRow[] };

  /**
   * The places of a pushed follower between which its own table changes. Any place beyond
   * them adds as much to the sum as the nearer one.
   */
  readonly moves?: readonly [number, number];
  readonly rows?: readonly IJointLaw.IRow[];
  readonly ratio?: number;
}
