import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { FLOWER_BANDS } from "../../internal/plant-geometry/FLOWER_BANDS";
import { FLOWER_COLORS } from "../../internal/plant-geometry/FLOWER_COLORS";
import { FLOWER_PROPORTIONS } from "../../internal/plant-geometry/FLOWER_PROPORTIONS";
import { FLOWER_UNITS } from "../../internal/plant-geometry/FLOWER_UNITS";
import { createFlower } from "../../internal/plant-geometry/createFlower";
import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { declareFlowerPart } from "../../internal/nature-parts/declareFlowerPart";

/** An oxeye daisy whose stem bends in the wind. */
export namespace AutoMovieArchetypeFlower {
  /**
   * Declares an oxeye daisy (Leucanthemum vulgare) rooted at the origin, or
   * another flower of one bloom on one stem.
   *
   * One stem rises to a bloom of rays round a disc, tilted toward `+Z`, over
   * leaves at its foot. A daisy's rays are white and its disc yellow, it tilts 45
   * degrees and has three leaves. The stem leans on its ground hinge and bows
   * along its height through its `stemBend` hinges, carrying the bloom while the
   * leaves stay on the ground. Yaw the plant so that the shot's mean wind runs
   * along its `Z`, the way the stem leans and bends.
   *
   * @param params The live shoot's mass, and any dimension to fix.
   * @param seed Draws the dimensions left out.
   */
  export function create(
    params: AutoMovieArchetypeFlower.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFlower.Affordance,
    AutoMovieArchetypeFlower.Dimension
  > {
    return createFlower(params, seed);
  }

  /**
   * The stem's hinge at the ground, carrying the stem and the bloom but not the
   * leaves.
   *
   * Its `+X` runs up the stem and its `+Y`, the axis, lies level along X.
   * Positive travel leans the stem toward `+Z`, up to 90 degrees either way.
   */
  export type Affordance = "stem";

  /**
   * The flower's dimensions.
   *
   * - `height`: from the ground to the upper edge of the bloom's back.
   * - `bloom`: the bloom's diameter.
   * - `leaf`: a leaf's length.
   * - `mass`: the live shoot.
   * - `tilt`: the bloom's lean from level, stated in the form.
   * - `radius`, `incline`, `rise`: the bloom's radius, its lean from upright, and
   *   the height it adds over the stem. The author states none of them.
   */
  export type Dimension =
    | "height"
    | "bloom"
    | "leaf"
    | "mass"
    | "radius"
    | "tilt"
    | "incline"
    | "rise";

  /**
   * Where the height, bloom and leaf come from: `published` draws an oxeye
   * daisy's, `specimen` takes the author's own and requires each.
   */
  export type Source = "published" | "specimen";

  /** A flower's counts, shares and thicknesses. */
  export interface IForm {
    /** How far the bloom leans from level toward the front, 0 to 90 degrees. */
    tilt: number;

    /**
     * Leaves round the stem's foot.
     *
     * @type uint32
     * @minimum 1
     */
    leaves: number;

    /** The disc's diameter as a share of the bloom's. */
    disc: number;

    /** The disc's thickness, metres. */
    discThickness: number;

    /** The rays' thickness, metres. */
    rayThickness: number;

    /** The stem's radius, metres. */
    stemRadius: number;

    /** A leaf's thickness, metres. */
    leafThickness: number;

    /** A leaf's width as a share of its length. */
    leafWidth: number;

    /** Where a leaf is widest, as a share of its length. */
    leafWidest: number;

    /** A leaf's rise from level, degrees. */
    leafRise: number;
  }

  /** An oxeye daisy's form, estimated where its source gives no figure. */
  export const FORM: Readonly<IForm> = FLOWER_PROPORTIONS;

  /** The parts that have a color of their own. */
  export type Colored = "stem" | "rays" | "disc" | "leaf";

  /** An oxeye daisy's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = FLOWER_COLORS;

  /** The live shoot's mass, and any drawn dimension to fix. */
  export interface IParams
    extends AutoMovieArchetypeDetail.IOptions, Partial<
      Record<
        Exclude<Dimension, "radius" | "tilt" | "incline" | "rise">,
        number
      >
    > {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Mass of the live shoot, kilograms. */
    mass: number;

    /** Where its sizes come from; `published` when absent. */
    source?: Source;

    /** What differs from {@link FORM}. */
    form?: Partial<IForm>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Unique in a scene; `flower` when absent. */
    id?: string;
  }

  /** Unit of every dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FLOWER_UNITS;

  /** The oxeye daisy's published bands, with their sources. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    FLOWER_BANDS;

  /** Reference live mass in kilograms. */
  export const REFERENCE = { mass: 0.00213 } as const;

  /** Parameters for the pure declarative flower part template. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly bloom?: PartMeasure;
    readonly leaf?: PartMeasure;

    /** What differs from {@link FORM}. */
    readonly form?: Readonly<Partial<IForm>>;

    /** Mass of the live shoot, kilograms; that of {@link REFERENCE} when absent. */
    readonly massKg?: PartMeasure;

    /** Material of the stem and the leaves. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Surface of the stem's lowest link in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a flower as one part that stands on its `base`.
   *
   * A size without a figure is the middle of its band. Degrees about the model's `+X`, so a
   * positive turn leans it toward `+Z`: `stem` leans the shoot where it leaves the ground and
   * `stemBend` bows it, a third of the bow at each of three nodes. The leaves stay on the
   * ground. `bloom` is the face of the bloom.
   *
   * @param params The sizes, the form and the mass.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFlowerPart(params);
  }
}
