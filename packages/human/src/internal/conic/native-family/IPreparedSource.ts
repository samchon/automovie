import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Invocation-local canonical controls, cap binding and independent density estimate.
 */
export interface IPreparedSource {
  values: number[][];
  knots: number[];
  layout: IAutoMovieHumanConicSection.ILayout;
  curvatureMatch: IAutoMovieHumanConicLoft.IFamily["curvatureMatch"];
  tips: IAutoMovieHumanConicLoft.IFamily["tips"];
  source: IAutoMovieViewPart;
  /**
   * Selected name/source identity participates in this local cache.
   */
  selected: IAutoMovieViewPart | undefined;
  /**
   * Named source identity in the same invocation cache.
   */
  name: string;
  girth: number;
}
