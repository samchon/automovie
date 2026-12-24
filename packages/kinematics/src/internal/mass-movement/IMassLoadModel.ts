import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassLoad } from "./IMassLoad";

/** The load of a movement over an interval, by polynomials and what they leave out. */
export interface IMassLoadModel {
  /**
   * Loads whose hull has the polynomials at every second. The first and the last one are
   * those at both ends.
   */
  readonly controls: readonly IMassLoad[];

  /** The place about which all moments are told, metres. */
  readonly about: IAutoMovieVector3;

  /** Greatest force that the polynomials leave out, newtons. */
  readonly force: number;

  /** Greatest moment about `about` that they leave out, newton metres. */
  readonly moment: number;

  /** The part of both that comes from rounding. It grows as the interval gets shorter. */
  readonly rounding: { readonly force: number; readonly moment: number };
}
