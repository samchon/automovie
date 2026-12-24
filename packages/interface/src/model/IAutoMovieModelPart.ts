import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieGeometry } from "./IAutoMovieGeometry";

/**
 * One piece of a model: a chunk of geometry, the material on it, and how it
 * attaches to the rig.
 *
 * A _skinned_ part deforms via its mesh's {@link IAutoMovieMeshSkin}, over the
 * links of the model's rig or over sibling rigid parts (`attachedBone` is
 * `null` either way); a _rigid_ part (a prop, a sword, a primitive limb) is
 * parented wholesale to one link via `attachedBone` and rides its transform.
 */
export interface IAutoMovieModelPart {
  /** Stable id within the model. */
  id: string;

  /** Human or LLM readable label, such as `"head"`; `null` if unnamed. */
  name: string | null;

  /** This part's geometry: a primitive or a mesh. */
  geometry: IAutoMovieGeometry;

  /**
   * Id of the material applied to this part, into the owning model's
   * `materials`. `null` uses the renderer's default material.
   */
  material: string | null;

  /**
   * Id of the link for rigid parenting, or `null` for mesh skinning or static root
   * geometry. If both this field and mesh skin are present, the viewer chooses
   * rigid attachment and ignores skin deformation; admission does not enforce
   * exclusion.
   */
  attachedBone: string | null;

  /**
   * Local transform of the part relative to its attachment (link or model
   * root); `null` means identity.
   */
  transform: IAutoMovieTransform | null;
}
