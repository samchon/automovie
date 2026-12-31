import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareAxillaryCrutchPart } from "../../internal/templates/props-equipment/legacy/aid-parts/declareAxillaryCrutchPart";

import { AXILLARY_CRUTCH_BANDS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/AXILLARY_CRUTCH_BANDS";
import { AXILLARY_CRUTCH_COLORS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/AXILLARY_CRUTCH_COLORS";

import { AXILLARY_CRUTCH_UNITS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/AXILLARY_CRUTCH_UNITS";


export namespace AutoMovieArchetypeAxillaryCrutch {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/**
   * The crutch as a composable part, at the sizes of {@link REFERENCE} and the middle of
   * {@link BANDS} where the author states no other.
   *
   * It stands as {@link create} stands it and has the same places. The reference mass holds
   * for the reference sizes, and any other crutch weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAxillaryCrutchPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE}, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Wall of the tubes; an estimate when absent. */
    readonly tubeWall?: PartMeasure;

    /** Mass of the whole crutch, kilograms. */
    readonly kg?: number;
  }

  /**
   * The affordance ids. The crutch stands on its tip at the origin with the pad
   * up `+Y`:
   *
   * - `grip`: the handgrip across the side rails, at the supplied height
   *   above the tip, a handle `gripLength` long that one hand bears the body's
   *   weight on in a power grip. Its frame sits on the handgrip's axis with
   *   `+Y` up and `+X` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the rubber tip at the origin, the floor contact, a surface whose
   *   `+Y` points down.
   * - `pad`: the underarm pad's top at the crutch's `length`, an unrotated
   *   surface frame with `+Y` up, `padDepth` along `X` by `padWidth` along
   *   `Z`, which the side of the chest presses below the armpit.
   */
  export type Affordance = "grip" | "tip" | "pad";

  /** The dimensions the author may fix inside their bands. */
  export type Dimension = "length" | "diameter" | "mass" | "gripLength" | "gripDiameter" | "gripHeight" | "splitHeight" | "railHeight" | "padWidth" | "padHeight" | "padDepth";

  /** What of a crutch has a colour of its own. */
  export type Colored = keyof typeof AXILLARY_CRUTCH_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = AXILLARY_CRUTCH_COLORS;

  /** Source and independent measurements. */
  export interface IParams extends IDetailOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length?: number;
    diameter: number;
    mass: number;
    gripLength: number;
    /** The handgrip's thickness; as thick as the shaft when left out. */
    gripDiameter?: number;
    gripHeight: number;
    splitHeight: number;
    railHeight: number;
    padWidth: number;
    padHeight: number;
    padDepth: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Manufacturer envelope. */
  export const BANDS: Readonly<Record<"length", IAutoMovieModelBand>> = AXILLARY_CRUTCH_BANDS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = AXILLARY_CRUTCH_UNITS;

  /**
   * Reference axillary crutch specimen measurements in metres and kilograms for
   * callers without a measured crutch. Pass all required dimensions explicitly
   * to `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<
    Pick<
      IParams,
      | "diameter"
      | "mass"
      | "gripLength"
      | "gripHeight"
      | "splitHeight"
      | "railHeight"
      | "padWidth"
      | "padHeight"
      | "padDepth"
    >
  > = {
    diameter: 0.022,
    mass: 1,
    gripLength: 0.115,
    gripHeight: 0.81,
    splitHeight: 0.42,
    railHeight: 0.55,
    padWidth: 0.18,
    padDepth: 0.06,
    padHeight: 0.04,
  };
}
