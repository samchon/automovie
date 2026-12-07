import type {
  IAutoMovieLoftViewSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * One admitted original source, before lofting or Boolean assembly.
 */
export interface HumanGlutealParentField {
  /**
   * Identical original production part, including its actual frame owner.
   */
  part: IAutoMovieViewPart;
  /**
   * Prepared original scalar/fullness/cap owner.
   */
  source: IAutoMovieLoftViewSource.ISource;
}
