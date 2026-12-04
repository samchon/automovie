import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeShavingRazor } from "./AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSqueezeTube } from "./AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";
import * as GroomingPropDraw from "../internal/handheld-accessories/GroomingPropDraw";

import { createCareItemArchetype } from "../internal/seeded-parameters/createCareItemArchetype";

/** Replays six saved personal-care recipes through their named producers. */
export namespace AutoMovieArchetypeCareItem {
  /**
   * Build the personal-care prop selected by a saved recipe.
   *
   * @param params A saved kind, optional scene ID and applicable fixed
   *   measurements. Only tube and razor recipes use the model field.
   * @param seed Numeric seed for omitted values and models. Without it the
   *   default tube is `alltub13_5` and the default razor is `edwinJagger`.
   * @returns The named prop with its measured dimensions and local contacts.
   *   The default scene ID is `careItem`.
   * @throws {AutoMovieArchetypeRefusal} If the kind, chosen model or fixed
   *   value is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeCareItem.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCareItem.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  > {
    return createCareItemArchetype(params, seed);
  }

  /* Compatibility tables and types for saved grooming prop recipes. */
  /**
   * The kinds, each built by its own producer: `tissue`
   * (`AutoMovieArchetypeTissue`), `comb` (`AutoMovieArchetypeComb`),
   * `toothbrush` (`AutoMovieArchetypeToothbrush`), `tube`, a squeeze tube
   * (`AutoMovieArchetypeSqueezeTube`), `razor`, a shaving razor
   * (`AutoMovieArchetypeShavingRazor`), and `lipstick`
   * (`AutoMovieArchetypeLipstick`).
   */
  export type Kind = GroomingPropDraw.Kind;

  /** The six accepted saved selectors in gallery order. */
  export const KINDS: typeof GroomingPropDraw.KINDS = GroomingPropDraw.KINDS;

  /** Estimated razor head size in metres, 0.04 across X and 0.015 along Z. */
  export const CARTRIDGE: typeof GroomingPropDraw.CARTRIDGE =
    GroomingPropDraw.CARTRIDGE;

  /** Exposed length of the lipstick bullet in metres, 0.015. */
  export const BULLET: typeof GroomingPropDraw.BULLET = GroomingPropDraw.BULLET;

  /**
   * The affordance ids across the six kinds; each kind's own producer documents
   * its places:
   *
   * - `grip`: where the hand holds the item: a precision pinch through a tissue's
   *   thickness or across a lipstick's case, a lateral grip along a comb's
   *   spine, a power grip at a toothbrush's or razor's handle middle, or round
   *   a tube's body.
   * - `face`: the working face: a tissue's wiping face up, a comb's teeth down, a
   *   toothbrush's bristles up, a razor's cartridge up, a lipstick bullet's tip
   *   along its axis, or a tube's nozzle along its axis.
   * - `cap`: a tube's cap, a control turned two turns to open; only the tube has
   *   it.
   */
  export type Affordance = GroomingPropDraw.Affordance;

  /**
   * Length follows Z. Width and thickness use the selected prop's construction
   * frame. Lengths use metres and mass uses kilograms.
   */
  export type Dimension = GroomingPropDraw.Dimension;

  /** Units for the saved recipe's dimensions and model figures. */
  export const UNITS: typeof GroomingPropDraw.UNITS = GroomingPropDraw.UNITS;

  /**
   * Saved selector, optional scene ID, applicable finite measurements and tube
   * or razor model.
   */
  export type IParams = GroomingPropDraw.IParams;

  /** Recorded tube diameter or correlated razor length and mass. */
  export type Figures = GroomingPropDraw.Figures;

  /** Ten Alltub diameter IDs and the Edwin Jagger and Gillette Mach3 razor IDs. */
  export type Model = GroomingPropDraw.Model;

  /**
   * Tube diameters and whole razor measurements, with the default record first
   * for each kind.
   */
  export const MODELS: typeof GroomingPropDraw.MODELS = GroomingPropDraw.MODELS;

  /** Allowed length bands in metres for each Alltub diameter. */
  export const TUBE_LENGTHS: typeof GroomingPropDraw.TUBE_LENGTHS =
    GroomingPropDraw.TUBE_LENGTHS;

  /**
   * Dimensions by saved kind. The selected tube diameter supplies its own
   * length band.
   */
  export const BANDS: typeof GroomingPropDraw.BANDS = GroomingPropDraw.BANDS;

  /**
   * Factory map from saved selectors to the corresponding narrow named
   * constructors.
   */
  export const PRODUCERS = {
    tissue: AutoMovieArchetypeTissue.create,
    comb: AutoMovieArchetypeComb.create,
    toothbrush: AutoMovieArchetypeToothbrush.create,
    tube: AutoMovieArchetypeSqueezeTube.create,
    razor: AutoMovieArchetypeShavingRazor.create,
    lipstick: AutoMovieArchetypeLipstick.create,
  } as const satisfies Readonly<Record<Kind, unknown>>;
}
