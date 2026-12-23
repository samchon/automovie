import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Where one movable panel stands, in world space, at one operating state.
 *
 * Produced by built-environment opening panel placement derivation, one per
 * panel in authored order; without a named state the record's own current state
 * is used, and a state the opening does not declare throws. A state is a
 * configuration, not a moment: a door swinging on screen is a shot motion clip
 * over `node`. The named state is applied to every opening and run that
 * declares it, so an ancestor leaf displaced by that state carries this panel
 * with it.
 *
 * @todo Waits for the engine's one joint family with couplings between
 *   coordinates. Then those joints replace this type, and a named state is a
 *   set of joint values.
 */
export interface IAutoMovieOpeningPanelPlacement {
  /** Panel id inside its opening. */
  panel: string;

  /** The visible element the panel drives. */
  element: string;

  /**
   * The staged node id {@link lowerBuiltEnvironment} emits for that element,
   * `"<environment id>/<element id>"`.
   */
  node: string;

  /** World translation of the panel's element. */
  position: IAutoMovieVector3;

  /** World rotation of the panel's element, as a unit quaternion. */
  rotation: IAutoMovieQuaternion;

  /** World per-axis scale of the panel's element. */
  scale: IAutoMovieVector3;
}
