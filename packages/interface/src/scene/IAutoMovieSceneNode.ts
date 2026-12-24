import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieRigPose } from "../rig/IAutoMovieRigPose";

/**
 * Placement of one model in a scene, plus what it is doing there.
 *
 * A scene node binds a model (a character or an object) to a world transform
 * and either a running motion clip or a held static pose. This is the seam
 * where automovie's structured building lowering and ordinary stage authoring
 * meet the renderer. A built environment defines logical rooms and visible
 * elements; its lowering places those elements here with the shared world
 * transform contract (see the scene coordinate note in the package README).
 */
export interface IAutoMovieSceneNode {
  /** Stable id for this placement. */
  id: string;

  /** Which model is placed here. */
  model: string;

  /** World placement (position / orientation / scale) of the model root. */
  transform: IAutoMovieTransform;

  /**
   * Id of the motion clip currently playing on this node, or `null` for a
   * static placement. Mutually exclusive with `pose`. Only meaningful for a
   * model that has a rig.
   */
  motion: string | null;

  /**
   * A pose of the model's rig that is held while `motion` is null, or null for
   * the model at rest. A node states one of the two at most, and an export that
   * finds both reports it.
   */
  pose: IAutoMovieRigPose | null;
}
