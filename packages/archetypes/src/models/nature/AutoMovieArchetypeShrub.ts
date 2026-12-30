import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { SHRUB_BANDS } from "../../internal/plant-geometry/SHRUB_BANDS";
import { SHRUB_COLORS } from "../../internal/plant-geometry/SHRUB_COLORS";
import { SHRUB_PROPORTIONS } from "../../internal/plant-geometry/SHRUB_PROPORTIONS";
import { SHRUB_UNITS } from "../../internal/plant-geometry/SHRUB_UNITS";
import { createShrub } from "../../internal/plant-geometry/createShrub";
import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { declareShrubPart } from "../../internal/nature-parts/declareShrubPart";

/** Constructs a rounded shrub whose main stems bend in the wind. */
export namespace AutoMovieArchetypeShrub {
  /**
   * A common boxwood (Buxus sempervirens) on the ground at the origin, `+Y`
   * up: a dense, rounded crown, one ellipsoid from near the ground to the
   * drawn height and as wide as the drawn width. Three stems, or its author's
   * number, carry its rigid sectors, and the visible crown blends their motion as
   * a continuous skin. Another rounded shrub takes its author's sizes and form.
   *
   * Each main stem bends in the wind on its own hinge at the ground, `stem0`
   * onward, siblings on the root: the hinge's `+X` runs up the stem and
   * its `+Y`, about which it turns, lies level across it, square to `Z`, so
   * positive travel leans the stem toward `+Z` and it bends up to 90 degrees
   * either way. Yaw the shrub so that the shot's mean wind runs along its
   * `Z`.
   *
   * @param params Source location, model id and any fixed dimensions.
   * @param seed A number that draws the unfixed dimensions inside their bands.
   * @returns The shrub model declaration.
   */
  export function create(
    params: AutoMovieArchetypeShrub.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShrub.Affordance,
    AutoMovieArchetypeShrub.Dimension
  > {
    return createShrub(params, seed);
  }

  /** Each main stem's hinge at the ground, carrying the stem and its crown sector. */
  export type Affordance = `stem${number}`;

  /** Metres: the ground to the crown's top and the crown's width; the mass, kilograms. */
  export type AuthoredDimension = "height" | "width" | "mass";

  /** The specimen and the slope of each stem from the root to the crown. */
  export type Dimension = AuthoredDimension | "stemRise" | "stemRun" | "stemLength";

  /**
   * Where the sizes come from: `published` draws a common boxwood's, `specimen`
   * takes the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /** A rounded shrub's main stems, and its crown and stems as shares of its size. */
  export interface IForm {
    /** Main stems round the root, each with an equal sector of the crown. */
    stems: number;

    /** The crown's lowest point as a share of the height. */
    crownBase: number;

    /** A stem's foot out from the middle, as a share of the half width. */
    stemFoot: number;

    /** A stem's upper end out from the middle, as a share of the half width. */
    stemHeart: number;

    /** A stem's radius as a share of the width. */
    stemRadius: number;
  }

  /** A boxwood's form, estimated where its sources give no figure. */
  export const FORM: Readonly<IForm> = SHRUB_PROPORTIONS;

  /** The parts that have a color of their own. */
  export type Colored = "crown" | "stem";

  /** A boxwood's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = SHRUB_COLORS;

  /** Source location, model id, source, form and any fixed dimensions. */
  export interface IParams
    extends
      Partial<Record<AuthoredDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /** What differs from {@link FORM}. */
    form?: Partial<IForm>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The scene model id, which defaults to shrub. */
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SHRUB_UNITS;

  /** Common boxwood's bands, with their sources. */
  export const BANDS: Readonly<Record<AuthoredDimension, IAutoMovieModelBand>> =
    SHRUB_BANDS;

  /** Parameters for the pure declarative shrub part template. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly width?: PartMeasure;

    /** What differs from {@link FORM}. */
    readonly form?: Readonly<Partial<IForm>>;

    /** Kilograms; the middle of its band when absent. */
    readonly massKg?: PartMeasure;

    /** Material of the stems. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Surface of the first stem in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a shrub as one part that stands on its `base`.
   *
   * A size without a figure is the middle of its band. Each `stem<k>` leans on its own hinge at
   * the ground with its sector of the crown, in degrees about the model's `+X`, so a positive
   * turn takes all of them toward `+Z`. Each stem carries a sector of the collider and its leaf
   * clusters. One web spans the sectors as they lean. The port `stem<k>Heart`
   * is a stem's end in the crown.
   *
   * @param params The sizes, the form and the mass.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShrubPart(params);
  }
}
