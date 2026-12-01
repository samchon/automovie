import type { IAutoMovieViewPart } from "../construction/IAutoMovieViewPart";

export interface IAutoMovieHumanSectionSiteGirth {
  type: "girth";
  girth: number;
  shoulder?: never;
  jet?: IAutoMovieViewPart.IKnot["jet"];
}
