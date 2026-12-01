import type { IAutoMovieViewPart } from "../construction/IAutoMovieViewPart";

export interface IAutoMovieHumanSectionSiteShoulder {
  type: "shoulder";
  shoulder: number;
  girth?: never;
  jet?: IAutoMovieViewPart.IKnot["jet"];
}
