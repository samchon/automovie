import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CHOPPING_BLOCK_COLORS } from "../../../internal/handheld-accessories/CHOPPING_BLOCK_COLORS";
import { CHOPPING_BLOCK_DRESS } from "../../../internal/handheld-accessories/CHOPPING_BLOCK_DRESS";
import { CHOPPING_BLOCK_UNITS } from "../../../internal/handheld-accessories/CHOPPING_BLOCK_UNITS";
import { createChoppingBlockArchetype } from "../../../internal/handheld-accessories/createChoppingBlockArchetype";
import { declareChoppingBlockPart } from "../../../internal/table-prop-parts/declareChoppingBlockPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a sawn round of wood on which logs are split. */
export namespace AutoMovieArchetypeChoppingBlock {
  /**
   * A chopping block: a sawn round standing on its end, on which logs are
   * split. Its origin is the centre of its foot on the ground, `+Y` up; `top`
   * is the chopping surface facing up.
   *
   * Use `detail: "high"` to show the ridges of the bark between the two cuts.
   *
   * @param params Source location, scene identity and positive dimensions.
   * @param seed Optional stream identity for a surrounding composition.
   * @returns The chopping block declaration.
   */
  export function create(
    params: AutoMovieArchetypeChoppingBlock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChoppingBlock.Affordance,
    AutoMovieArchetypeChoppingBlock.Dimension
  > {
    const { detail, ...block } = params;
    return dressModel(
      createChoppingBlockArchetype(block, seed),
      detail,
      CHOPPING_BLOCK_DRESS,
    );
  }

  /**
   * The block as a composable part, the reference block where the author states no other.
   *
   * It stands as {@link create} stands it, and its port `top` carries the log that is split.
   * Another block weighs as pine unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareChoppingBlockPart(params, REFERENCE);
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
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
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
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    radius: 0.2,
    height: 0.55,
    mass: 35,
  };
}
