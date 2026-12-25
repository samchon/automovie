import type { IAutoMovieMaterializeCompiledEffects } from "./IAutoMovieMaterializeCompiledEffects";

/**
 * Film-global cues owned by a production and film pair, seeded by protocol
 * `automovie.film-effect-seed.v1`.
 */
export interface IAutoMovieMaterializeCompiledEffectsFilm
  extends IAutoMovieMaterializeCompiledEffects.IInputs {
  /** Discriminant of the film owner. */
  type: "film";

  /** Film seed identity. Both strings enter the film seed hash unchanged. */
  seedOwner: IAutoMovieMaterializeCompiledEffects.IFilmSeedOwner;
}
