import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMoviePropPlacement } from "./IAutoMoviePropPlacement";

/**
 * A model that stands in an environment as a thing others can name, with what it
 * claims about its place.
 *
 * The model carries everything else: its parts, joints, solids and contacts.
 */
export interface IAutoMoviePropSpec {
  /** Id of the thing in its environment. */
  node: string;

  /** What stands there. */
  model: IAutoMovieModel;

  /**
   * Relations, footprint and clearances, checked against the place. Absent, the
   * thing claims nothing itself. Others may still cite its contacts and keep
   * clear of it.
   */
  placement?: IAutoMoviePropPlacement;

  /**
   * Id of the external file that draws the model; absent or `null` when its own
   * parts draw it. Measurements always read the parts of the model.
   */
  modelRef?: string | null;
}
