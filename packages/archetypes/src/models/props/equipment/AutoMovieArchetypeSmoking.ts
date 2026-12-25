import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { ISmokingPropDrawKindModels } from "../../../internal/handheld-accessories/ISmokingPropDrawKindModels";
import type { ISmokingPropDrawParams } from "../../../internal/handheld-accessories/ISmokingPropDrawParams";
import { SMOKING_PROP_DRAW_BANDS } from "../../../internal/handheld-accessories/SMOKING_PROP_DRAW_BANDS";
import { SMOKING_PROP_DRAW_KINDS } from "../../../internal/handheld-accessories/SMOKING_PROP_DRAW_KINDS";
import { SMOKING_PROP_DRAW_MODELS } from "../../../internal/handheld-accessories/SMOKING_PROP_DRAW_MODELS";
import { SMOKING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/SMOKING_PROP_DRAW_UNITS";
import type { SmokingPropDrawAffordance } from "../../../internal/handheld-accessories/SmokingPropDrawAffordance";
import type { SmokingPropDrawDimension } from "../../../internal/handheld-accessories/SmokingPropDrawDimension";
import type { SmokingPropDrawFigures } from "../../../internal/handheld-accessories/SmokingPropDrawFigures";
import type { SmokingPropDrawKind } from "../../../internal/handheld-accessories/SmokingPropDrawKind";
import type { SmokingPropDrawModel } from "../../../internal/handheld-accessories/SmokingPropDrawModel";
import { createSmokingArchetype } from "../../../internal/handheld-accessories/createSmokingArchetype";
import { AutoMovieArchetypeLighter } from "../household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";

/** Declares any smoking prop by its kind, for a recipe that was saved. */
export namespace AutoMovieArchetypeSmoking {
  /**
   * Read a saved smoking prop recipe and call the producer for its kind.
   *
   * @param params Source location, kind, authored dimensions, optional
   *   identifier and model when applicable.
   * @param seed The seed that draws the lighter model when omitted.
   * @returns The smoking prop declaration.
   */
  export function create(
    params: AutoMovieArchetypeSmoking.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSmoking.Affordance,
    AutoMovieArchetypeSmoking.Dimension
  > {
    return createSmokingArchetype(params, seed);
  }

  /**
   * The kinds: `cigarette` (`AutoMovieArchetypeCigarette`) and `lighter`, a
   * pocket lighter (`AutoMovieArchetypeLighter`).
   */
  export type Kind = SmokingPropDrawKind;

  /** The original kinds for the saved smoking prop recipe. */
  export const KINDS: readonly Kind[] = SMOKING_PROP_DRAW_KINDS;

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
   * - `valve`: a lighter's gas lever, a button the thumb presses its travel deep.
   * - `valvePad`: the top of that button, where the thumb lies.
   */
  export type Affordance = SmokingPropDrawAffordance;

  /** The original dimension for the saved smoking prop recipe. */
  export type Dimension = SmokingPropDrawDimension;

  /** The original units for the saved smoking prop recipe. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SMOKING_PROP_DRAW_UNITS;

  /** The original iparams for the saved smoking prop recipe. */
  export type IParams = ISmokingPropDrawParams;

  /** The original figures for the saved smoking prop recipe. */
  export type Figures = SmokingPropDrawFigures;

  /** The original model for the saved smoking prop recipe. */
  export type Model = SmokingPropDrawModel;

  /** The original models for the saved smoking prop recipe. */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<Exclude<ISmokingPropDrawKindModels[K], "specimen">, Figures>
    >;
  }> = SMOKING_PROP_DRAW_MODELS;

  /** The original bands for the saved smoking prop recipe. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = SMOKING_PROP_DRAW_BANDS;

  /** The named producer selected by each saved kind. */
  export const PRODUCERS = {
    cigarette: AutoMovieArchetypeCigarette.create,
    lighter: AutoMovieArchetypeLighter.create,
  } as const satisfies Readonly<Record<Kind, unknown>>;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
