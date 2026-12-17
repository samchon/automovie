import type { IAutoMovieEnvironmentGrade } from "./IAutoMovieEnvironmentGrade";
import type { IAutoMovieEnvironmentHeight } from "./IAutoMovieEnvironmentHeight";
import type { IAutoMovieEnvironmentPadArea } from "./IAutoMovieEnvironmentPadArea";

/** Ground made level, such as the bed of a building. */
export interface IAutoMovieEnvironmentPad {
  /** Id, unique among the terrain's pads, paths, waters and points. */
  id: string;

  /** Where it lies. */
  area: IAutoMovieEnvironmentPadArea;

  /**
   * Its level; that of the frame its area lies in when absent: the anchor, the
   * entry or the terrain's origin.
   */
  height?: IAutoMovieEnvironmentHeight;

  /** How the ground returns to the relief around it. */
  grade: IAutoMovieEnvironmentGrade;

  /**
   * Levels the ground around the area and leaves none in it, where what stands
   * there has its own floor.
   */
  open?: true;
}
