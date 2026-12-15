import type { IAutoMovieMaterializeCompiledEffects } from "../scene/IAutoMovieMaterializeCompiledEffects";
import type { IAutoMovieShotContract } from "./IAutoMovieShotContract";

/**
 * Shot-local cues owned by a shot contract, seeded by protocol
 * `automovie.effect-stream.v1`.
 */
export interface IAutoMovieMaterializeCompiledEffectsShot
  extends IAutoMovieMaterializeCompiledEffects.IInputs {
  /** Discriminant of the shot-contract owner. */
  type: "shot";

  /**
   * Shot owner whose id seeds shot-local streams; absent only in the
   * film-owner branch.
   */
  contract: IAutoMovieShotContract;
  /**
   * Film seed identity; forbidden in the shot-contract branch. Both strings
   * enter the film seed hash unchanged.
   */
  seedOwner?: never;
}
