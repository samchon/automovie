import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";

/**
 * One rigid part of the mouth behind the lining in a prepared realistic
 * Human, bound to the bone that carries it.
 */
export interface IAutoMovieHumanPreparedSkinMouthPart {
  /**
   * Bone the part rides: the upper teeth and gum ride `head`; the lower teeth,
   * the lower gum and the tongue ride `jaw`.
   */
  bone: "head" | "jaw";

  /**
   * Piece name: `mouth.teeth.upper`, `mouth.teeth.lower`, `mouth.gum.upper`,
   * `mouth.gum.lower` or `mouth.tongue`.
   */
  name: string;

  /** Material id: `human.enamel`, `human.gingiva` or `human.tongue`. */
  material: string;

  /** Triangle mesh in rest metres about the bone's rest origin. */
  mesh: IAutoMovieMesh;
}
