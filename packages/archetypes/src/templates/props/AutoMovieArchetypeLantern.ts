import { LANTERN_REFERENCE } from "../../internal/templates/props-equipment/hand-prop-parts/LANTERN_REFERENCE";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMovieModelValue, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareLanternPart } from "../../internal/templates/props-equipment/hand-prop-parts/declareLanternPart";
import { LANTERN_BANDS } from "../../internal/templates/props-equipment/production-gear/LANTERN_BANDS";
import { LIGHT_COLORS } from "../../internal/templates/props-equipment/practical-lighting/LIGHT_COLORS";

/**
 * Declares a hurricane lantern with a hinged bail and an upward burner socket
 * inside its hollow globe.
 */
export namespace AutoMovieArchetypeLantern {

  /**
   * The lantern as a composable part, at its maker's sizes and those of {@link REFERENCE}
   * where the author states no other.
   *
   * It stands as {@link create} stands it and has the same places and controls. The maker's
   * mass holds for the maker's sizes, and any other lantern weighs by its matter unless `kg`
   * states it.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLanternPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the published lantern, metres, each as {@link IParams} explains it. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          | "height"
          | "shade"
          | "crown"
          | "wall"
          | "overall"
          | "base"
          | "bail"
          | "fount"
          | "wire"
          | "tube"
          | "lift",
          PartMeasure
        >
      >
    > {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the whole lantern, kilograms. */
    readonly kg?: number;
  }

  /** Dimensions of the lantern in metres and kilograms. */
  export type Dimension =
    | "height"
    | "shade"
    | "crown"
    | "wall"
    | "overall"
    | "base"
    | "bail"
    | "fount"
    | "wire"
    | "tube"
    | "lift"
    | "mass";

  /** A published catalogue source or the author's own specimen. */
  export type Size = "published" | "specimen";

  /**
   * An upper bail `grip` and `hook`, upward `light` at the globe base, the
   * hinge of the `bail` and the `lift` that raises the globe off the burner.
   */
  export type Affordance = "grip" | "hook" | "light" | "bail" | "lift";

  /**
   * Source location, optional ID, explicit fount height and bail wire diameter
   * in metres, and the sizes of a `specimen`.
   */
  export interface IParams extends Readonly<Partial<Record<"detail", "low" | "high">>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /**
     * `published`, the default, takes the maker's sizes; `specimen` the
     * author's, who then states each of them.
     */
    size?: Size;

    /** Globe axial height in metres. */
    height?: number;

    /** Globe lower diameter in metres. */
    shade?: number;

    /** Globe upper diameter, which the cap takes too, in metres. */
    crown?: number;

    /** Thickness of the globe's glass in metres. */
    wall?: number;

    /** Body height to the top of the cap in metres. */
    overall?: number;

    /** Fount base diameter in metres. */
    base?: number;

    /** Height to the top of the raised bail wire in metres. */
    bail?: number;

    /** Total lantern mass in kilograms. */
    mass?: number;

    /** Burner fount height in metres. */
    fount: number;

    /** Bail wire diameter in metres. */
    wire: number;

    /** Diameter of the two side air tubes in metres; 0.012 when absent. */
    tube?: number;

    /** How far the globe and its cap rise in metres; 0.015 when absent. */
    lift?: number;

    /** Opacity of the globe's glass; 0.15 when absent. */
    opacity?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The painted tin, the globe's glass, and the bail's and the lever's wire. */
  export type Colored = "tin" | "glass" | "wire";

  /** A lantern's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = LIGHT_COLORS.lantern;

  /**
   * Reference fount height and bail wire diameter in metres, for display and
   * for callers without a measured lantern.
   */
  export const REFERENCE: Readonly<Pick<IParams, "fount" | "wire">> = LANTERN_REFERENCE;

  /** Published dimensions of the maker's lantern, which a specimen replaces. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelValue>>
  > = LANTERN_BANDS;
}
