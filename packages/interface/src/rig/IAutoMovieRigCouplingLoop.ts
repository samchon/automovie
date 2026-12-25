import type { IAutoMovieDirections } from "../staging/term/IAutoMovieDirections";
import type { IAutoMovieRigBreaking } from "./IAutoMovieRigBreaking";

/** Two frames of one rig that stay joined and so close a loop in the tree. */
export interface IAutoMovieRigCouplingLoop {
  /** The variant. */
  readonly type: "loop";

  /** Id among the couplings. */
  readonly id: string;

  /** A link or a site. */
  readonly a: string;

  /** A link or a site on another branch. */
  readonly b: string;

  /**
   * What holds between them. A rig has no clock, so a coupling whose values change
   * over time or are read at a moment is left out, with a finding.
   */
  readonly hold: IAutoMovieDirections;

  /**
   * What it bears before it opens for good, such as the mortar between two stones that
   * the tree of joints does not join. It is read as the one of a joint is. Absent, it
   * never opens by a load.
   */
  readonly breaks?: IAutoMovieRigBreaking;
}
