import { CHOPPING_BLOCK_REFERENCE } from "../../internal/templates/chopping-block/table-prop-parts/CHOPPING_BLOCK_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { CHOPPING_BLOCK_COLORS } from "../../internal/templates/chopping-block/handheld-accessories/CHOPPING_BLOCK_COLORS";

import { CHOPPING_BLOCK_UNITS } from "../../internal/templates/chopping-block/handheld-accessories/CHOPPING_BLOCK_UNITS";

import { declareChoppingBlockPart } from "../../internal/templates/chopping-block/table-prop-parts/declareChoppingBlockPart";

export namespace AutoMovieArchetypeChoppingBlock {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/**
   * The block as a composable part, the reference block where the author states no other.
   *
   * It stands on its end at the origin, and its port `top` carries the log that is split.
   * Another block weighs as pine unless `kg` states it.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareChoppingBlockPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference block, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Mass of the block, kilograms. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * The affordance id `top`: the round block's chopping face at its `height`,
   * an unrotated surface frame at its centre with `+Y` up, its `radius` twice
   * across, where wood is set to be split.
   */
  export type Affordance = "top";

  /** The round's radius and height, and its mass. */
  export type Dimension = "radius" | "height" | "mass";

  /** What of a chopping block has a colour of its own. */
  export type Colored = keyof typeof CHOPPING_BLOCK_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = CHOPPING_BLOCK_COLORS;

  /** Source location, scene identity and authored dimensions. */
  export interface IParams
    extends Record<Dimension, number>, IDetailOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CHOPPING_BLOCK_UNITS;

  /**
   * Reference specimen dimensions in metres and kilograms, for display and for
   * callers without a measured chopping block.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = CHOPPING_BLOCK_REFERENCE;
}
