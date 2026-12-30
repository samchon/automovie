import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { GRASS_BANDS } from "../../internal/plant-geometry/GRASS_BANDS";
import { GRASS_COLORS } from "../../internal/plant-geometry/GRASS_COLORS";
import { GRASS_PROPORTIONS } from "../../internal/plant-geometry/GRASS_PROPORTIONS";
import { GRASS_UNITS } from "../../internal/plant-geometry/GRASS_UNITS";
import { createGrass } from "../../internal/plant-geometry/createGrass";
import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { declareGrassPart } from "../../internal/nature-parts/declareGrassPart";

/** Constructs a bunchgrass clump whose blades and culms lean in the wind. */
export namespace AutoMovieArchetypeGrass {
  /**
   * A little bluestem (Schizachyrium scoparium) clump on the ground at the
   * origin, `+Y` up: leaf blades of the drawn length and width rising from
   * the crown, and five flowering culms fanning to the drawn height and
   * width, each with its raceme round its upper end. Another bunchgrass takes
   * its author's sizes and form.
   *
   * Each blade and each culm leans in the wind on its own hinge at the ground,
   * `blade0` and `culm0` on, siblings on the root: the hinge's `+X` runs up the
   * blade or culm and its `+Y`, about which it turns, lies level across it,
   * square to `Z`, so positive travel leans it toward `+Z`, up to 90 degrees
   * either way. Yaw the clump so that the shot's mean wind runs along its `Z`.
   * Each leans as one stiff piece.
   *
   * @param params Source location, model id and any fixed dimensions.
   * @param seed A number that draws the unfixed dimensions inside their bands.
   * @returns The grass clump model declaration.
   */
  export function create(
    params: AutoMovieArchetypeGrass.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGrass.Affordance,
    AutoMovieArchetypeGrass.Dimension
  > {
    return createGrass(params, seed);
  }

  /** The hinge at the foot of each leaf blade, and of each culm with its raceme. */
  export type Affordance = `blade${number}` | `culm${number}`;

  /**
   * Metres: the ground to the culms' tips, the clump's width across them, a
   * leaf blade's length and width; the mass, kilograms.
   */
  export type Dimension = "height" | "width" | "blade" | "bladeWidth" | "mass";

  /**
   * Where the sizes come from: `published` draws little bluestem's, `specimen`
   * takes the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /** A bunchgrass clump's counts, shares and thicknesses. */
  export interface IForm {
    /**
     * Leaf blades in the clump.
     *
     * @type uint32
     * @minimum 1
     */
    blades: number;

    /** A blade's lean from upright, degrees. */
    bladeLean: IAutoMovieModelDeclaration.IExpression<never>;

    /** A blade's thickness, metres. */
    bladeThickness: number;

    /**
     * Flowering culms in the clump.
     *
     * @type uint32
     * @minimum 1
     */
    culms: number;

    /** The first culm's bearing from `+Z` toward `+X`, degrees. */
    culmBearing: number;

    /** A culm's radius, metres. */
    culmRadius: number;

    /** The crown's width as a share of the clump's. */
    crown: number;

    /** The raceme's share of a culm, from its tip down. */
    raceme: number;

    /** A raceme's radius, metres, greater than the culm's inside it. */
    racemeRadius: number;
  }

  /** Little bluestem's form, estimated where its sources give no figure. */
  export const FORM: Readonly<IForm> = GRASS_PROPORTIONS;

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "culm" | "raceme";

  /** Little bluestem's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = GRASS_COLORS;

  /** Source location, model id, source, form and any fixed dimensions. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /** What differs from {@link FORM}. */
    form?: Partial<IForm>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The scene model id, which defaults to grass. */
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = GRASS_UNITS;

  /** Little bluestem's bands, with their sources. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    GRASS_BANDS;

  /** Parameters for the pure declarative grass clump part template. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly width?: PartMeasure;
    readonly blade?: PartMeasure;
    readonly bladeWidth?: PartMeasure;

    /** What differs from {@link FORM}. */
    readonly form?: Readonly<Partial<IForm>>;

    /** Kilograms; the middle of its band when absent. */
    readonly massKg?: PartMeasure;

    /** Material of the blades and the culms. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Surface of the first culm in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a clump of grass as one part that stands on its `base`.
   *
   * A size without a figure is the middle of its band. Each `blade<k>` and `culm<k>` leans on
   * its own hinge at the ground, in degrees about the model's `+X`, so a positive turn takes
   * all of them toward `+Z`. The port `culm<k>Tip` is a culm's end.
   *
   * @param params The sizes, the form and the mass.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareGrassPart(params);
  }
}
