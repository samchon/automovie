import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";
import type { IAutoMovieJointAxes } from "./IAutoMovieJointAxes";
import type { IAutoMovieJointConstraint } from "./IAutoMovieJointConstraint";

/**
 * One bone in an {@link IAutoMovieSkeleton}: identity, parent, rest pose, range
 * of motion and optional clinical axes.
 *
 * The geometry phase produces a generated character's bones; the ingest package
 * derives an imported glTF or VRM's.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieBone {
  /** Which normalized humanoid slot this bone fills. Unique within a skeleton. */
  bone: AutoMovieHumanoidBone;

  /**
   * Parent bone, or `null` for the sole root. Defines the space in which `rest`
   * and articulation are expressed.
   */
  parent: AutoMovieHumanoidBone | null;

  /**
   * Rest-pose local transform relative to parent at zero articulation. FK
   * composes rest rotation with articulation and rotates rest translation by
   * the parent frame; FK ignores `rest.scale`, and lowering emits unit bone
   * scales.
   */
  rest: IAutoMovieTransform;

  /**
   * Range of motion of this joint. `null` states none: the joint turns freely,
   * whatever its name, and a check of a pose names it in a warning. The figures
   * of a person state all of theirs.
   */
  constraint: IAutoMovieJointConstraint | null;

  /**
   * The local axes this joint's flexion, abduction and twist turn about, in the
   * bone's rest frame. Omitted, they are those the caller hands over for this
   * bone, then the default basis. `validateModel` refuses a degenerate or
   * non-orthogonal triple.
   */
  axes?: IAutoMovieJointAxes;
}
