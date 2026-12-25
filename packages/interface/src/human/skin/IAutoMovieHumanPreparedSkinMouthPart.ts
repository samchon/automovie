import type { IAutoMovieMesh } from "../../model/IAutoMovieMesh";

/**
 * One part beside the skin of the body and the globes in a prepared realistic Human: the teeth, the
 * gums and the tongue behind the lining of the mouth, and further parts such as a beard.
 */
export interface IAutoMovieHumanPreparedSkinMouthPart {
  /** Link of the rig that carries the part. A part that bends has weights on the links that hang from it, too. */
  bone: string;

  /** Name of the part, unique in the skin. */
  name: string;

  /** Id of its material in the model. */
  material: string;

  /**
   * Triangle mesh in rest metres. A rigid part is skinned wholly to `bone`. One that the jaw
   * carries has a target per jaw channel that slides the jaw beyond its turn, named by the
   * channel.
   */
  mesh: IAutoMovieMesh;
}
