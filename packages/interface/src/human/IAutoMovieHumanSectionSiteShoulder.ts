import type { IAutoMovieViewPart } from "../construction/IAutoMovieViewPart";

/** A sourced conic shoulder in `(0, 1)`. */
export interface IAutoMovieHumanSectionSiteShoulder {
  type: "shoulder";
  shoulder: number;
  girth?: never;
  jet?: IAutoMovieViewPart.IKnot["jet"];
}
