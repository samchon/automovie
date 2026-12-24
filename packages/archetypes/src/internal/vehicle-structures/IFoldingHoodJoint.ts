import type { IAutoMovieModelAnchor } from "@automovie/interface";

/** A folding hood's lip, or the gore between it and the foot. */
export interface IFoldingHoodJoint {
  /** The joint's id. */
  id: "hood" | "hoodFold";

  /** What it moves about. */
  kind: "hinge";

  /** The line all the gores turn about. */
  at: IAutoMovieModelAnchor;

  /** The gore's turn from open to folded, degrees. */
  travel: number;

  /** The gore. */
  carries: readonly string[];

  /** A hood hangs on the body itself. */
  rides: null;

  /** The middle gore's share of the lip's turn. */
  follows?: { type: "ratio"; id: "hood"; ratio: number };
}
