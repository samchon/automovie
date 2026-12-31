import type { IAutoMovieCompiledEnvironment } from "../../environment/IAutoMovieCompiledEnvironment";
import type { IAutoMovieMaterializeCompiledEffectsShot } from "../shot/IAutoMovieMaterializeCompiledEffectsShot";
import type { IAutoMovieShotEffectCue } from "../shot/IAutoMovieShotEffectCue";
import type { IAutoMovieEffectRecipe } from "./IAutoMovieEffectRecipe";
import type { IAutoMovieMaterializeCompiledEffectsFilm } from "./IAutoMovieMaterializeCompiledEffectsFilm";
import type { IAutoMovieWorldEffectZone } from "./IAutoMovieWorldEffectZone";

/**
 * Owner selection and source data for deterministic effect-stream
 * materialization.
 */
export namespace IAutoMovieMaterializeCompiledEffects {
  /**
   * Materialize effect cues into deterministic streams.
   *
   * A shot owns shot-local cues and a production and film pair owns
   * film-global cues; each owner derives a domain-separated stream seed from
   * its identity, the cue, and the recipe and zone it activates. The shot
   * protocol `automovie.effect-stream.v1` hashes the shot id with the recipe
   * and zone seeds, and the film protocol `automovie.film-effect-seed.v1`
   * hashes the owner pair with the whole recipe and zone records. The seed is
   * the first 13 hex digits of that SHA-256, a 52-bit safe integer. Domain tags
   * distinguish the serialized inputs; truncation still permits different
   * inputs to share a seed.
   *
   * A cue without one zone and one recipe, without a time or with the id of an
   * earlier cue has no stream but a finding; the other cues keep theirs. Streams
   * are ordered by code-unit cue id, every stream steps at the caller's
   * `fixedStepSeconds`, and each carries the SHA-256 of its canonical JSON,
   * computed without a Node built-in. Bounds, recipe and intensity are deep
   * copies, so editing a stream never edits the inputs or the cue.
   */
  export type IProps =
    | IAutoMovieMaterializeCompiledEffectsShot
    | IAutoMovieMaterializeCompiledEffectsFilm;

  /**
   * Effect zone whose world-space volume is read from a placement of a compiled
   * place (`IAutoMovieCompiledEnvironment.placements`) rather than stated directly.
   */
  export interface IZoneFromPlace {
    /** Stable zone id. */
    readonly id: string;

    /** Existing deterministic effect recipe id. */
    readonly recipe: string;

    /**
     * Explicit non-negative safe-integer deterministic zone seed.
     *
     * @minimum 0
     */
    readonly seed: number;

    /** Placement id or entry id in `place.placements` supplying world bounds. */
    readonly placement: string;
  }

  /** The recipe and zone tables, optional compiled place, step and cues both owner branches materialize. */
  export interface IInputs {
    /**
     * Borrowed effect recipe table. An id that several rows carry names none of
     * them. Output recipes are deep copies.
     */
    recipes: readonly IAutoMovieEffectRecipe[];

    /**
     * Borrowed effect zone table, with direct bounds or backed by a placement in
     * `place`. An id that several rows carry names none of them. Output bounds
     * are deep copies.
     */
    zones: readonly (IAutoMovieWorldEffectZone | IZoneFromPlace)[];

    /**
     * Optional compiled place supplying placement bounds for place-bound effect
     * zones (`IZoneFromPlace`).
     */
    place?: Pick<IAutoMovieCompiledEnvironment, "placements">;

    /**
     * Simulation step in seconds on the cue clock, copied into every stream.
     * It is finite and above zero, or no stream is given; film materialization
     * uses denominator/numerator seconds.
     */
    fixedStepSeconds: number;

    /**
     * Borrowed cues with start-inclusive, end-exclusive seconds. Empty
     * input produces no streams.
     */
    cues: readonly IAutoMovieShotEffectCue[];
  }

  /** The production and film pair whose identity seeds film-global streams. */
  export interface IFilmSeedOwner {
    /**
     * Production identity in the film seed domain, which the caller supplies
     * and admits.
     */
    production: string;
    /**
     * Film identity within the production, included in the seed independently
     * of the cue id.
     */
    film: string;
  }
}
