import type { IAutoMovieViewPart } from "../construction/IAutoMovieViewPart";

/** A taut-tape girth, mm, solved on the site's box. */
export interface IAutoMovieHumanSectionSiteGirth {
  type: "girth";
  girth: number;
  shoulder?: never;
  jet?: IAutoMovieViewPart.IKnot["jet"];
}
