import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/** One closed section carried along the way, such as a rail, a beam or a cable. */
export interface IAutoMovieEnvironmentCarrierSection {
  /** Id, unique among the cars and sections, and neither `stops` nor `walls`. */
  id: string;

  /**
   * Its outlines, metres, each in order round it, in the frame of the way: `x`
   * along its `+X` and `y` along its `+Y`.
   *
   * @minItems 1
   */
  outlines: readonly (readonly IAutoMovieVector2[])[];

  /**
   * Straight lengths from each point of the path to the next. Absent, the fewest
   * that keep the section on its course.
   *
   * @type uint32
   * @minimum 1
   */
  segments?: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
