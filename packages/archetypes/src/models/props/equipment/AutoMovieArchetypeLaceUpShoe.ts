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
   * @param params The sole's authored footprint.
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

  /** Sole footprint dimensions in metres. */
  export type Dimension = "length" | "width";

  /** Source location, required sole footprint dimensions and optional scene identity. */
  export interface IParams extends Record<Dimension, number> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Unique scene prop id. */
    id?: string;
  }
}
