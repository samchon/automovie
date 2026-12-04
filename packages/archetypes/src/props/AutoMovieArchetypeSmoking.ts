import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import * as SmokingPropDraw from "../internal/handheld-accessories/SmokingPropDraw";
import { SmokingRecipe } from "../internal/handheld-accessories/SmokingRecipe";

/** Public operations for Auto Movie Archetype Smoking. */
export namespace AutoMovieArchetypeSmoking {
  /**
   * Read a saved smoking prop recipe and call the producer for its kind.
   *
   * @param params The saved kind, fixed values, optional identifier and model
   *   when applicable.
   * @param seed The seed that draws the saved dimensions and model, or
   *   undefined for the original defaults.
   * @returns The selected prop in its original frame.
   * @throws {AutoMovieArchetypeRefusal} When the model or a fixed parameter
   *   lies outside its admitted recipe.
   */
  export function create(
    params: AutoMovieArchetypeSmoking.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSmoking.Affordance,
    AutoMovieArchetypeSmoking.Dimension
  > {
    const kind: AutoMovieArchetypeSmoking.Kind = params.kind;

    // The saved input spans every variant. The selected producer checks its original recipe.
    return SmokingRecipe.PRODUCERS[kind](params, seed);
  }

  /**
   * The kinds: `cigarette` (`AutoMovieArchetypeCigarette`) and `lighter`, a
   * pocket lighter (`AutoMovieArchetypeLighter`).
   */
  export type Kind = SmokingPropDraw.Kind;

  /** The original kinds for the saved smoking prop recipe. */
  export const KINDS: typeof SmokingPropDraw.KINDS = SmokingRecipe.KINDS;

  /**
   * The affordance ids across both kinds; see
   * `AutoMovieArchetypeCigarette.Affordance` and
   * `AutoMovieArchetypeLighter.Affordance` for their places:
   *
   * - `grip`: a cigarette's pinch just beyond its filter, or the hand round a
   *   lighter's body.
   * - `mouth`: a cigarette's filter end, which the lips take.
   * - `flame`: where the fire is: a cigarette's lit end, or the point above a
   *   lighter's top where its flame stands.
   * - `wheel`: a lighter's spark wheel, a knob the thumb rolls a quarter turn.
   * - `valve`: a lighter's gas lever, a button the thumb presses 3 mm.
   */
  export type Affordance = SmokingPropDraw.Affordance;

  /** The original dimension for the saved smoking prop recipe. */
  export type Dimension = SmokingPropDraw.Dimension;

  /** The original units for the saved smoking prop recipe. */
  export const UNITS: typeof SmokingPropDraw.UNITS = SmokingPropDraw.UNITS;

  /** The original iparams for the saved smoking prop recipe. */
  export type IParams = SmokingPropDraw.IParams;

  /** The original figures for the saved smoking prop recipe. */
  export type Figures = SmokingPropDraw.Figures;

  /** The original model for the saved smoking prop recipe. */
  export type Model = SmokingPropDraw.Model;

  /** The original models for the saved smoking prop recipe. */
  export const MODELS: typeof SmokingPropDraw.MODELS = SmokingPropDraw.MODELS;

  /** The original bands for the saved smoking prop recipe. */
  export const BANDS: typeof SmokingPropDraw.BANDS = SmokingPropDraw.BANDS;

  /** The named producer selected by each saved kind. */
  export const PRODUCERS = SmokingRecipe.PRODUCERS;
}
