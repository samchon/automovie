import type { IAutoMovieVector3 } from "@automovie/interface";

/** The shared world-space geometry and clock of the fall and haul. */
export interface IEdgeRescueScene {
  /**
   * The lip under the faller's hands, world metres.
   */
  lip: IAutoMovieVector3;

  /**
   * How far past the lip the prone rescuer's shoulders lie, metres.
   */
  reach: number;

  /**
   * Unit horizontal out over the drop.
   */
  out: IAutoMovieVector3;

  /**
   * Unit along the edge.
   */
  along: IAutoMovieVector3;

  /**
   * The release, seconds.
   */
  release: number;

  /**
   * The catch, seconds.
   */
  caught: number;

  /**
   * The grip's arrest ends and the haul starts, seconds.
   */
  haul: number;

  /**
   * The haul ends and the kneel starts, seconds.
   */
  kneel: number;

  /**
   * The scene's end, seconds.
   */
  end: number;

  /**
   * Whether the catch holds.
   */
  holds: boolean;

  /**
   * The grip at the catch, world metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The grip at a second of the haul, world metres.
   */
  gripAt(t: number): IAutoMovieVector3;
}
