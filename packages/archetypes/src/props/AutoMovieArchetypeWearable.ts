import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { WearableRecipe } from "../internal/wearable-geometry/WearableRecipe";
import * as WornPropDraw from "../internal/wearable-geometry/WornPropDraw";

/** Replays saved watches, hats, spectacles and cycling helmets. */
export namespace AutoMovieArchetypeWearable {
  /**
   * Build the named wearable selected by a saved recipe.
   *
   * @param params Saved kind, optional scene ID and measurement overrides
   *   admitted by that shape. The default ID is `wearable`.
   * @param seed Numeric seed for omitted measurements. Omit it for the recorded
   *   band defaults.
   * @returns The wearable in its authored local frame with its holding and
   *   wearing sites. A watch also has a readable dial.
   * @throws {AutoMovieArchetypeRefusal} If the kind or fixed value is
   *   inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeWearable.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWearable.Affordance,
    AutoMovieArchetypeWearable.Dimension
  > {
    const kind: AutoMovieArchetypeWearable.Kind = params.kind;

    // The saved input spans every variant. The selected producer checks its original recipe.
    return WearableRecipe.PRODUCERS[kind](params, seed);
  }

  /**
   * The kinds, each built by its own producer: `watch`, a wristwatch
   * (`AutoMovieArchetypeWatch`), `hat` (`AutoMovieArchetypeHat`), `spectacles`
   * (`AutoMovieArchetypeSpectacles`) and `helmet`, a cycling helmet
   * (`AutoMovieArchetypeCyclingHelmet`).
   */
  export type Kind = WornPropDraw.Kind;

  /** Accepted saved selectors in gallery order. */
  export const KINDS: typeof WornPropDraw.KINDS = WearableRecipe.KINDS;

  /**
   * Authored thickness of the watch strap, hat brim and spectacle frame, 0.004
   * metres.
   */
  export const THIN: typeof WornPropDraw.THIN = WornPropDraw.THIN;

  /** Authored width of the straight watch strap, 0.02 metres. */
  export const STRAP: typeof WornPropDraw.STRAP = WornPropDraw.STRAP;

  /**
   * The affordance ids across the four kinds; each kind's own producer states
   * its places:
   *
   * - `hold`: where a hand takes the item to put it on or take it off: a hat's
   *   brim or a helmet's side wall on its right, the spectacles' bridge at the
   *   front, or a watch's case side.
   * - `brace`: a helmet's left side wall, where the second hand takes it
   *   opposite the hold to put it on with both hands; only the helmet has it.
   * - `wear`: the socket that seats on the body: the crown's inside onto the
   *   head, facing down, for a hat or helmet; the bridge's back onto the nose
   *   for spectacles; the strap's inside onto the wrist for a watch.
   * - `face`: a watch's dial, facing up, which the wearer reads; only the watch
   *   has it.
   */
  export type Affordance = WornPropDraw.Affordance;

  /**
   * Three geometric measures in metres and whole mass in kilograms. Width,
   * depth and height describe the selected model's physical shape.
   */
  export type Dimension = WornPropDraw.Dimension;

  /** Units shared by the four wearable measurement records. */
  export const UNITS: typeof WornPropDraw.UNITS = WornPropDraw.UNITS;

  /** Saved kind, optional scene ID and measurements admitted by that shape. */
  export type IParams = WornPropDraw.IParams;

  /** Applicable width, depth, height and mass ranges for each saved shape. */
  export const BANDS: typeof WornPropDraw.BANDS = WornPropDraw.BANDS;

  /** Maps each saved selector to its narrow named authoring factory. */
  export const PRODUCERS = WearableRecipe.PRODUCERS;
}
