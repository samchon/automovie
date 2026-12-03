import type { IAutoMovieMaterializeCompiledEffects } from "./IAutoMovieMaterializeCompiledEffects";

/**
 * Film-global cues owned by a production and film pair, seeded by protocol
 * `automovie.film-effect-seed.v1`.
 */
export interface IAutoMovieMaterializeCompiledEffectsFilm
  extends IAutoMovieMaterializeCompiledEffects.IInputs {
  /** Discriminant of the film owner. */
  type: "film";

  /**
   * Shot owner whose id seeds shot-local streams; absent only in the
   * film-owner branch.
   */
  contract?: never;
  /**
   * Film seed identity; forbidden in the shot-contract branch. Both strings
   * enter the film seed hash unchanged.
   */
  seedOwner: IAutoMovieMaterializeCompiledEffects.IFilmSeedOwner;
}
