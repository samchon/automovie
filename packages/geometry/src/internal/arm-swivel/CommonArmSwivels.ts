import type { IArmSwivelLimit } from "./IArmSwivelLimit";
import type { IArmSwivelRefusal } from "./IArmSwivelRefusal";

/** The swivels that several keys of one arm admit together. */
export type CommonArmSwivels =
  | CommonArmSwivels.IFixed
  | CommonArmSwivels.IFeasible
  | CommonArmSwivels.IEmpty
  | CommonArmSwivels.IUndecided;
export namespace CommonArmSwivels {
  /** A key exceeds a limit that no swivel changes. */
  export interface IFixed {
    /** Discriminator. */
    readonly type: "fixed";

    /** The first such key. */
    readonly key: number;

    /** The limits it exceeds at every swivel. */
    readonly limits: readonly IArmSwivelLimit[];
  }

  /** Some swivels suit every key. */
  export interface IFeasible {
    /** Discriminator. */
    readonly type: "feasible";

    /** The common arcs, sorted. */
    readonly arcs: readonly IArc[];
  }

  /** Every swivel is refused by some key. */
  export interface IEmpty {
    /** Discriminator. */
    readonly type: "empty";

    /**
     * As few refusals as cover the turn from 0 to 360 together, in order.
     * Leaving one out opens a gap. An arc across 0 counts as its two parts.
     */
    readonly conflict: readonly IConflict[];
  }

  /** No swivel is proven to suit every key, and some are left undecided. */
  export interface IUndecided {
    /** Discriminator. */
    readonly type: "undecided";

    /** The arcs that no key refuses, sorted. A pose has to be read there to admit it. */
    readonly arcs: readonly IArc[];
  }

  /** One common arc, degrees. */
  export interface IArc {
    /** The start, within the turn from 0. */
    readonly from: number;

    /** The end, not before `from`. */
    readonly to: number;

    /** The middle, the swivel farthest from both ends. */
    readonly middle: number;

    /** The swivel nearest 0, from -180 to 180. */
    readonly nearest: number;
  }

  /** One key's part in a conflict. */
  export interface IConflict {
    /** The key's index. */
    readonly key: number;

    /** What it refuses. */
    readonly refusal: IArmSwivelRefusal;
  }
}
