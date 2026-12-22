import type { IAutoMovieWindStream } from "../physics/IAutoMovieWindStream";
import type { IAutoMovieGarmentChamber } from "./IAutoMovieGarmentChamber";
import type { IAutoMovieSoftAerodynamics } from "./IAutoMovieSoftAerodynamics";

/** The air around and inside a worn garment. */
export interface IAutoMovieGarmentAerodynamics extends IAutoMovieSoftAerodynamics {
  /** Local streams that add to the wind. Absent: the wind alone. */
  streams?: readonly IAutoMovieWindStream[];

  /**
   * Share of the passing air that a body stops before the cloth in its lee. Absent: none.
   *
   * @minimum 0
   * @maximum 1
   */
  shelter?: number;

  /** The air between the garment and the body. Absent: it has no pressure of its own. */
  chamber?: IAutoMovieGarmentChamber;
}
