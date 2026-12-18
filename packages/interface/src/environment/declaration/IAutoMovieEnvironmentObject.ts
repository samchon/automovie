import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePropSpec } from "../../harness/IAutoMoviePropSpec";
import type { IAutoMovieSpace } from "../../scene/IAutoMovieSpace";
import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/**
 * One model, standing as it is.
 *
 * Its anchors are the model's joints and sites by their ids, such as `seat`, and
 * the ones stated here.
 */
export interface IAutoMovieEnvironmentObject {
  /** Discriminator. */
  type: "object";

  /** The model. */
  model: IAutoMovieEnvironmentModelSource;

  /**
   * Further frames in the model's space, by anchor name. One with the id of a
   * joint or site stands in its place.
   */
  anchors?: Readonly<Record<string, IAutoMovieRigidTransform>>;

  /** Patches in the model's space that carry others; none when absent. */
  space?: IAutoMovieSpace;

  /**
   * Registers the model as a prop that motions and checks can name. Absent, it is
   * scenery only.
   */
  prop?: Omit<IAutoMoviePropSpec, "node" | "model">;
}
