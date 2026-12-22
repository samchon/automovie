import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createLaceUpShoeArchetype } from "../../../internal/wearable-geometry/createLaceUpShoeArchetype";

/** A table prop with open eyelets for a separately authored lace. */
export namespace AutoMovieArchetypeLaceUpShoe {
  /**
   * Build a shoe resting on its sole at Y=0 with its toe toward +Z. The
   * `laceLeft` and `laceRight` circular apertures sit at the upper mouths of
   * the rear eyelets. Left is +X. The shoe has three pairs of open eyelets.
   *
   * @param params The sole's authored footprint and the shoe's mass.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createLaceUpShoeArchetype(params, seed);
  }

  /** The two rear eyelet apertures beside the tongue. */
  export type Affordance = "laceLeft" | "laceRight";

  /** The sole's footprint in metres and the shoe's mass in kilograms. */
  export type Dimension = "length" | "width" | "mass";

  /** Where the shoe is declared, its measures and an optional scene identity. */
  export interface IParams extends Record<Dimension, number> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Unique scene prop id. */
    id?: string;
  }
}
