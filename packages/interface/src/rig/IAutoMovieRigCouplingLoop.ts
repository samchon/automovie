import type { IAutoMovieDirections } from "../staging/term/IAutoMovieDirections";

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
}
