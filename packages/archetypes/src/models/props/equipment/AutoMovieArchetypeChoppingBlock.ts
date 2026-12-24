import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CHOPPING_BLOCK_UNITS } from "../../../internal/handheld-accessories/CHOPPING_BLOCK_UNITS";
import { createChoppingBlockArchetype } from "../../../internal/handheld-accessories/createChoppingBlockArchetype";

/** Constructs the chopping block archetype from its recipe. */
export namespace AutoMovieArchetypeChoppingBlock {
  /**
   * A chopping block: a sawn round standing on its end, on which logs are
   * split. Its origin is the centre of its foot on the ground, `+Y` up; `top`
   * is the chopping surface facing up.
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
    return createChoppingBlockArchetype(params, seed);
  }

  /* The chopping block's dimensions and surface. */
  /**
   * The affordance id `top`: the round block's chopping face at its `height`,
   * an unrotated surface frame at its centre with `+Y` up, its `radius` twice
   * across, where wood is set to be split.
   */
  export type Affordance = "top";

  /** The round's radius and height, and its mass. */
  export type Dimension = "radius" | "height" | "mass";

  /** Source location, scene identity and authored dimensions. */
  export interface IParams extends Record<Dimension, number> {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CHOPPING_BLOCK_UNITS;
}
