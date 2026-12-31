import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePropSpec } from "../../harness/IAutoMoviePropSpec";
import type { IAutoMovieSpace } from "../../scene/IAutoMovieSpace";
import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";
import type { IAutoMovieEnvironmentWay } from "./IAutoMovieEnvironmentWay";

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
   * Sites of the model with an area on which a body walks, such as a deck, a ramp or the
   * treads of a stair. Each is one patch of ground beside those of `space`. The sites
   * that a way names are ground already. None when absent.
   *
   * A site goes with the joints that carry it. So a route leads over a deck where its
   * hinge has brought it, and over none that stands upright.
   *
   * @uniqueItems
   */
  grounds?: readonly string[];

  /** Ways over or through the model between other places; none when absent. */
  ways?: readonly IAutoMovieEnvironmentWay[];

  /**
   * Registers the model as a prop that motions and checks can name. Absent, it is
   * scenery only.
   */
  prop?: Omit<IAutoMoviePropSpec, "node" | "model">;

  /**
   * Least distance in metres from which a camera may view this object without
   * breaking its backdrop viewing distance demand. Absent, no minimum viewing
   * distance is checked.
   *
   * @exclusiveMinimum 0
   */
  readonly minimumViewingDistance?: number;
}
