import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { GROOMING_PROP_DRAW_BANDS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_BANDS";
import { GROOMING_PROP_DRAW_KINDS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_KINDS";
import { GROOMING_PROP_DRAW_MODELS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_MODELS";
import { GROOMING_PROP_DRAW_TUBE_LENGTHS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_TUBE_LENGTHS";
import { GROOMING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawAffordance } from "../../../internal/handheld-accessories/GroomingPropDrawAffordance";
import type { GroomingPropDrawDimension } from "../../../internal/handheld-accessories/GroomingPropDrawDimension";
import type { GroomingPropDrawFigures } from "../../../internal/handheld-accessories/GroomingPropDrawFigures";
import type { GroomingPropDrawKind } from "../../../internal/handheld-accessories/GroomingPropDrawKind";
import type { GroomingPropDrawModel } from "../../../internal/handheld-accessories/GroomingPropDrawModel";
import type { IGroomingPropDrawKindModels } from "../../../internal/handheld-accessories/IGroomingPropDrawKindModels";
import { createCareItemArchetype } from "../../../internal/seeded-parameters/createCareItemArchetype";
import { AutoMovieArchetypeSqueezeTube } from "../container/AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeComb } from "../household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeTissue } from "../household/AutoMovieArchetypeTissue";
import { AutoMovieArchetypeShavingRazor } from "../tool/AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

/** Replays six saved personal-care recipes through their named producers. */
export namespace AutoMovieArchetypeCareItem {
  /**
   * Build the personal-care prop selected by a saved recipe.
   *
   * @param params A saved kind, optional scene ID and applicable fixed
   *   measurements. Only tube and razor recipes use the model field.
   * @param seed Optional stream for model choice and tube length.
   * @returns A model declaration.
   */
  export function create(
    params: AutoMovieArchetypeCareItem.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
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
  export type Kind = GroomingPropDrawKind;

  /** The six accepted selectors. */
  export const KINDS: readonly Kind[] = GROOMING_PROP_DRAW_KINDS;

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
   * - `cap`: a tube's cap, a control with measured opening travel, or a lipstick's,
   *   which slides off, held at `capGrip`.
   * - `twist`: the ring at a lipstick's end, which turns its `bullet` in.
   * - `pivot`: a razor's cartridge, which tilts under the skin's push.
   */
  export type Affordance = GroomingPropDrawAffordance;

  /**
   * Length follows Z. Width and thickness use the selected prop's construction
   * frame. Lengths use metres and mass uses kilograms.
   */
  export type Dimension = GroomingPropDrawDimension;

  /** Units for the saved recipe's dimensions and model figures. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = GROOMING_PROP_DRAW_UNITS;

  /**
   * Saved selector, optional scene ID, applicable finite measurements and tube
   * or razor model.
   */
  export type IParams =
    | ({ kind: "toothbrush" } & AutoMovieArchetypeToothbrush.IParams)
    | ({ kind: "comb" } & AutoMovieArchetypeComb.IParams)
    | ({ kind: "tissue" } & AutoMovieArchetypeTissue.IParams)
    | ({ kind: "razor" } & AutoMovieArchetypeShavingRazor.IParams)
    | ({ kind: "lipstick" } & AutoMovieArchetypeLipstick.IParams)
    | ({ kind: "tube" } & AutoMovieArchetypeSqueezeTube.IParams);

  /** Recorded tube diameter or correlated razor length and mass. */
  export type Figures = GroomingPropDrawFigures;

  /** Ten Alltub diameter IDs and the Edwin Jagger and Gillette Mach3 razor IDs. */
  export type Model = GroomingPropDrawModel;

  /**
   * Tube diameters and whole razor measurements of each kind.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IGroomingPropDrawKindModels[K], Figures>>;
  }> = GROOMING_PROP_DRAW_MODELS;

  /** Allowed length bands in metres for each Alltub diameter. */
  export const TUBE_LENGTHS: Readonly<
    Partial<Record<Model, IAutoMovieModelBand | IAutoMovieModelValue>>
  > = GROOMING_PROP_DRAW_TUBE_LENGTHS;

  /**
   * Dimensions by saved kind. The selected tube diameter supplies its own
   * length band.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = GROOMING_PROP_DRAW_BANDS;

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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
