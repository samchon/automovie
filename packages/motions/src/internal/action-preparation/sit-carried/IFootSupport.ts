import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IPart as IIFootSupportPart } from "../i-foot-support/IPart";

/**
 * A foot's ground windows and its optional part-relative approach and rest.
 */
export interface IFootSupport {
  /**
   * The side of the leg the support holds.
   */
  side: AutoMovieHumanSide;

  /**
   * Windows in which the leg keeps its original world goal on the floor.
   */
  grounded: (t: number) => boolean;

  /**
   * The moving footrest, when the seat names one that supplies a frame.
   */
  part?: IIFootSupportPart;
}
