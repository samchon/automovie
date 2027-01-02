import { LONG_CANE_REFERENCE } from "../../internal/templates/props-equipment/aid-parts/LONG_CANE_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareLongCanePart } from "../../internal/templates/props-equipment/aid-parts/declareLongCanePart";
import { LONG_CANE_BANDS } from "../../internal/templates/props-equipment/handheld-accessories/LONG_CANE_BANDS";
import { LONG_CANE_COLORS } from "../../internal/templates/props-equipment/handheld-accessories/LONG_CANE_COLORS";
import { LONG_CANE_UNITS } from "../../internal/templates/props-equipment/handheld-accessories/LONG_CANE_UNITS";

/** Declares a blind traveller's long white cane. */
export namespace AutoMovieArchetypeLongCane {

  /**
   * The cane as a composable part, at the sizes of {@link REFERENCE} where the author states no
   * other.
   *
   * It stands as {@link create} stands it and has the same places. The reference mass holds
   * for the reference sizes, and any other cane weighs by its matter unless `kg` states it.
   * The bore of its grip is the shaft, so a grip thinner than the shaft has no solid.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLongCanePart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE}, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Wall of the shaft's tube; an estimate when absent. */
    readonly tubeWall?: PartMeasure;

    /** Mass of the whole cane, kilograms. */
    readonly kg?: number;
  }

  /**
   * The affordance ids. The cane lies along `+Y` from its tip at the origin:
   *
   * - `grip`: the handle at the top, `gripLength` long and centred half that below the
   *   top, where one hand holds the cane in a power grip as an extension of the
   *   index finger. Its frame sits on the axis with `+X` along the shaft and
   *   `+Y` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the tip at the origin that touches the floor, a surface whose `+Y`
   *   points down.
   */
  export type Affordance = "grip" | "tip";

  /** The sizes the author states, metres, and `mass`, kilograms. */
  export type Dimension =
    | "length"
    | "diameter"
    | "mass"
    | "gripLength"
    | "gripDiameter"
    | "foot";

  /** What of a cane has a colour of its own. */
  export type Colored = keyof typeof LONG_CANE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = LONG_CANE_COLORS;

  /** Source and independent measurements. */
  export interface IParams extends Readonly<Partial<Record<"detail", "low" | "high">>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    diameter: number;
    mass: number;
    gripLength: number;
    gripDiameter: number;
    /** Length of the red foot, metres; a quarter metre when absent. */
    foot?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The lengths one maker offers. The author may state any other. */
  export const BANDS: Readonly<Record<"length", IAutoMovieModelBand>> = LONG_CANE_BANDS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = LONG_CANE_UNITS;

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured long cane.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "length" | "diameter" | "mass" | "gripLength" | "gripDiameter">
  > = LONG_CANE_REFERENCE;
}
