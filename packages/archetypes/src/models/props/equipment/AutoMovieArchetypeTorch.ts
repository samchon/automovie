import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareTorchPart } from "../../../internal/hand-prop-parts/declareTorchPart";
import { HAND_LIGHT_DRESSES } from "../../../internal/practical-lighting/HAND_LIGHT_DRESSES";
import { LIGHT_COLORS } from "../../../internal/practical-lighting/LIGHT_COLORS";
import { TORCH_MODELS } from "../../../internal/practical-lighting/TORCH_MODELS";
import { TORCH_UNITS } from "../../../internal/practical-lighting/TORCH_UNITS";
import { createTorchArchetype } from "../../../internal/practical-lighting/createTorchArchetype";
import { drawTorchHead } from "../../../internal/practical-lighting/drawTorchHead";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares a handheld electric flashlight with lens and momentary switch
 * contacts.
 */
export namespace AutoMovieArchetypeTorch {
  /**
   * Declare a round flashlight, one of Maglite's or its author's own, standing on
   * its tail along `+Y`.
   *
   * The barrel grip faces `-Z`, the lens follows the upward beam axis, and the
   * switch on the `+Z` side stands out of the barrel by `switchTravel` metres
   * and presses inward until it is flush. Use `detail: "high"` to show the
   * knurled grip, the tail cap, and the bezel round the sunk lens.
   *
   * @param params Source location, optional scene ID, explicit head length,
   *   switch offset and switch travel, and Maglite model selection (or supply
   *   a compiler `seed` to draw the model). The ID defaults to `torch`.
   * @param seed Compiler seed for choosing the model when `params.model` is
   *   omitted.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTorch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTorch.Affordance,
    AutoMovieArchetypeTorch.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createTorchArchetype(own, seed),
      detail,
      HAND_LIGHT_DRESSES.torch,
      drawTorchHead,
    );
  }

  /**
   * The flashlight as a composable part, Maglite's 2-cell where the author states no other,
   * with the head and switch of {@link REFERENCE}.
   *
   * It stands as {@link create} stands it, with the same places and control and a site
   * `switchPush` on the button. A model's mass holds for the model's sizes, and any other
   * flashlight weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTorchPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the chosen model, metres. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "radius" | "mass">, PartMeasure>>
    > {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The Maglite model; `twoCellD` when absent. */
    readonly model?: Model;

    /** Mass with the batteries, kilograms. */
    readonly kg?: number;
  }

  /** Barrel `grip`, axial `lens` and inward-moving side `switch`. */
  export type Affordance = "grip" | "lens" | "switch";

  /**
   * Tail-to-lens length, barrel diameter and its half `radius`, head diameter
   * and length, and the switch's offset, travel and diameter in metres.
   * Battery-inclusive mass is in kilograms.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "radius"
    | "mass"
    | "headDiameter"
    | "headLength"
    | "switchOffset"
    | "switchTravel"
    | "switchDiameter";

  /** Units used by the flashlight declaration. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TORCH_UNITS;

  /**
   * Where length, both diameters and mass come from: `published` takes one of the
   * {@link MODELS}, `specimen` the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /** The parts that have a color of their own. */
  export type Colored = "barrel" | "head" | "button";

  /** A flashlight's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = LIGHT_COLORS.torch;

  /**
   * Source location, optional scene ID, model selection and explicit head and
   * switch dimensions. The selected catalogue row supplies length, diameters
   * and mass together, and an override of one of them is reported; a specimen
   * names no model and states all four.
   */
  export interface IParams extends Partial<
    Record<"length" | "diameter" | "headDiameter" | "mass", number>
  >, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Selects a Maglite D-cell model. Supply this or a compiler `seed`. */
    model?: Model;

    /** Scene object ID, defaulting to `torch`. */
    id?: string;

    /** Axial length of the wider head in metres. */
    headLength: number;

    /** Distance from the head down the barrel to the switch in metres. */
    switchOffset: number;

    /** Inward button travel of the switch, below the barrel's radius, in metres. */
    switchTravel: number;

    /** Diameter of the switch in metres; 0.012 when absent. */
    switchDiameter?: number;
  }

  /**
   * Correlated length, barrel and head diameters and battery-inclusive mass of
   * one model.
   */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /** Maglite 2-cell and 3-cell D LED models, `twoCellD` and `threeCellD`. */
  export type Model = keyof typeof TORCH_MODELS;

  /**
   * Whole flashlight dimensions and masses with batteries. The models share the
   * same barrel diameter.
   */
  export const MODELS: Readonly<Record<Model, Figures>> = TORCH_MODELS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(TORCH_MODELS),
  } as const;

  /**
   * Reference head and switch measurements in metres, for display and for
   * callers without a measured flashlight.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "headLength" | "switchOffset" | "switchTravel">
  > = {
    headLength: 0.04,
    switchOffset: 0.02,
    switchTravel: 0.002,
  };
}
