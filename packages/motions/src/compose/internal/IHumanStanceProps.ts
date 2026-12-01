import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

/*
 * What a stance is taken from and to.
 */
export interface IHumanStanceProps {
  /*
   * The leading side.
   */
  lead: AutoMovieHumanSide;

  /*
   * The line's heading, degrees about +Y.
   */
  line: number;

  /*
   * The stance's middle on the floor, world metres.
   */
  centre: IAutoMovieVector3;

  /*
   * Seconds since the action's start: the stance forms over `[from, to]`
   * and is held, bouncing when asked, to `until`.
   */
  from: number;
  to: number;
  until: number;
  bounce: boolean;

  /*
   * The ankles' greatest rise while stepping, metres.
   */
  clearance: number;
}
