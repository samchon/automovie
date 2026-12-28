import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareSledPart } from "../../internal/gym-parts/declareSledPart";
import { SLED_MODELS } from "../../internal/training-apparatus/SLED_MODELS";
import { SLED_UNITS } from "../../internal/training-apparatus/SLED_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createSledArchetype } from "../../internal/training-apparatus/createSledArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A push sled, also called a prowler, with two poles to push it by. */
export namespace AutoMovieArchetypeSled {
  /**
   * A push sled: a weighted base on the floor with two upright poles a pusher
   * leans into.
   *
   * The base runs forward along `+Z` from its back edge at the origin, centred
   * on `X`, and the pusher stands behind it at `-Z`, facing `+Z`. The two poles
   * rise from the base's back corners; `left` and `right` are the upper reach
   * of each, the pusher's left and right hand's handle (`left` at `+X`, the
   * pusher's left as it faces `+Z`), taken from behind (`-Z`) with the pole's
   * axis along `+X` of the frame; `top` is the base's upper face, where plates are
   * loaded.
   *
   * Use `detail: "high"` for a base welded from runners and cross tubes under its deck and
   * for capped push poles.
   *
   * @param params Measurements and source for one apparatus.
   * @param seed Selects any unspecified catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSled.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSled.Affordance,
    AutoMovieArchetypeSled.Dimension
  > {
    const { detail, ...sled } = params;
    return dressModel(
      createSledArchetype(sled, seed),
      detail,
      TRAINING_DRESSES.sled,
    );
  }

  /**
   * The affordance ids:
   *
   * - `left`, `right`: the poles' tops, the pusher's left and right handles,
   *   taken from `-Z`.
   * - `top`: the base's top.
   */
  export type Affordance = "left" | "right" | "top";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the poles' tops above the floor.
   * - `spacing`: between the poles' axes.
   * - `length`, `width`: the base's.
   * - `base`: the base's height.
   * - `pole`, `hand`: a pole's thickness and the part of it each hand takes.
   * - `poleInset`: from the base's back edge to the poles' axes; a pole's thickness when
   *   absent, an estimated place.
   * - `poleMass`: one pole's, kilograms, a part of `mass`.
   * - `mass`: kilograms, unloaded.
   */
  export type Dimension = "height" | "spacing" | "length" | "width" | "base" | "pole" | "poleInset" | "hand" | "poleMass" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SLED_UNITS;

  /**
   * Rogue's push sleds, each picked whole:
   *
   * - `Slice`: Rogue's Slice sled.
   * - `Echo Dog`: Rogue's Echo Dog sled, 36.5 in long, 25 in wide and 37.5 in
   *   tall.
   */
  export type Model = keyof typeof SLED_MODELS;

  /**
   * Each sled's figures, metres and kilograms, by catalogue number: Rogue's Slice
   * Sled, "27.5 x 22.75 in", 37.25 in to the handles' tops, 65 lb
   * (https://support.roguefitness.com/hc/en-us/articles/47308098443156-Product-Guide-Rogue-Slice-Sled);
   * its Echo Dog Sled, 36.5 x 25 in, 37.5 in high with its uprights, 87 lb
   * (https://www.roguefitness.com/rogue-echo-dog-sled).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = SLED_MODELS;

  /**
   * The parts that have a color of their own:
   *
   * - `base`, `poles`: each its own.
   */
  export type Colored = "base" | "poles";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.sled;

  /**
   * The measured push poles and base, metres and kilograms, and the author's own
   * sizes in place of the named sled's.
   */
  export interface IParams
    extends
      Record<"spacing" | "hand" | "base" | "pole" | "poleMass", number>,
      Partial<Record<"length" | "width" | "height" | "mass" | "poleInset", number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /**
     * Rogue's sled, which gives the length, width, height and mass the author
     * leaves out, or a `specimen`, whose author states all four; drawn from the
     * seed when absent.
     */
    model?: Model | "specimen";

    /** The model's id, unique in a scene; `sled` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS = {} as const;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(SLED_MODELS),
  } as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    spacing: 0.5,
    base: 0.1,
    hand: 0.12,
    pole: 0.04,
    poleMass: 2.3,
  } as const;

  /** A push sled as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: Model | "specimen";
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a push sled as one part running along `+Z` with two upright push poles.
   *
   * Exposes `top`, `left` and `right`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSledPart(params);
  }
}
