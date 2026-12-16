import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";

/** A sourced conic shoulder in `(0, 1)`. */
export interface IAutoMovieHumanSectionSiteShoulder {
  /** Discriminator of a shoulder site. */
  type: "shoulder";

  /**
   * Conic shoulder of the site's section.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  shoulder: number;

  /** Absent: the shoulder is sourced, not solved from a girth. */
  girth?: never;

  /**
   * Derivatives of the shoulder along the whole source's normalized parameter;
   * absent, the outline interpolates them.
   */
  jet?: IAutoMovieViewPart.IKnot["jet"];
}
