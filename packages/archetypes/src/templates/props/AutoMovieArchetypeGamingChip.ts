import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { GAMING_CHIP_COLORS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/GAMING_CHIP_COLORS";

import type { TabletopStackContact } from "../../internal/templates/props-equipment/legacy/handheld-accessories/TabletopStackContact";

import { declareGamingChipPart } from "../../internal/templates/props-equipment/legacy/table-prop-parts/declareGamingChipPart";


export namespace AutoMovieArchetypeGamingChip {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/**
   * The chip as a composable part, the reference chip where the author states no other.
   *
   * It lies as {@link create} lays it, and fingers take it round its rim. Its port `top` carries
   * the next chip of a stack. Another chip weighs by its filled plastic unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGamingChipPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference chip, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Mass of the chip, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The affordance ids. The chip lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the chip's diameter, its `+Y` up; any turn about it
   *   is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another chip's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another chip stacks on.
   */
  export type Affordance = TabletopStackContact;

  /** Disc diameter and thickness in metres, and whole mass in kilograms. */
  export type Dimension = "diameter" | "thickness" | "mass";

  /** What of a chip has a colour of its own. */
  export type Colored = keyof typeof GAMING_CHIP_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = GAMING_CHIP_COLORS;

  /** Measurements and source for the chip. */
  export interface IParams extends IChip, IDetailOptions {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `gamingChip`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The chip cross-section and mass. */
  export interface IChip {
    /** Disc diameter in metres. */
    diameter: number;

    /** Disc height in metres. */
    thickness: number;

    /** Chip mass in kilograms. */
    mass: number;
  }

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured gaming chip.
   */
  export const REFERENCE: Readonly<IChip> = {
    diameter: 0.039,
    thickness: 0.0033,
    mass: 0.01,
  };
}
