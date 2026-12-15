import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";

/** A taut-tape girth, mm, solved on the site's box. */
export interface IAutoMovieHumanSectionSiteGirth {
  /** Discriminator of a girth site. */
  type: "girth";

  /** Taut-tape girth around the site's section, mm. */
  girth: number;

  /** Absent: the girth solves the shoulder. */
  shoulder?: never;

  /**
   * Derivatives of the girth along the whole source's normalized parameter,
   * mm; absent, the outline interpolates them.
   */
  jet?: IAutoMovieViewPart.IKnot["jet"];
}
