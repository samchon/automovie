import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Where one carriage of a run stands, in world space, at one state.
 *
 * Produced by connector carriage placement derivation,
 * one per carriage in authored order. Without a named state the record's own
 * current state is used. The pose is the carriage element's world matrix with
 * every moving member's displacement for that state applied down the hierarchy;
 * a member whose operation lacks the named state contributes none and stands at
 * its rest transform.
 *
 * @todo Waits for the engine's one joint family with couplings between
 *   coordinates. Then those joints replace this type, and a named state is a
 *   set of joint values.
 */
export interface IAutoMovieConnectorCarriagePlacement {
  /** Carriage id inside its connector. */
  carriage: string;

  /** The visible element the carriage drives. */
  element: string;

  /**
   * The staged node id {@link lowerBuiltEnvironment} emits for that element,
   * `"<environment id>/<element id>"`.
   */
  node: string;

  /** World translation of the carriage's element. */
  position: IAutoMovieVector3;

  /** World rotation of the carriage's element, as a unit quaternion. */
  rotation: IAutoMovieQuaternion;

  /** World per-axis scale of the carriage's element. */
  scale: IAutoMovieVector3;

  /**
   * Logical space the state says this carriage serves, or null when it serves
   * none (a counterweight) or the state gives the carriage no entry.
   */
  serves: string | null;
}
