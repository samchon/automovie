import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createLaceUpShoeArchetype } from "../../internal/wearable-geometry/createLaceUpShoeArchetype";
import { readLaceUpShoeEyelets } from "../../internal/wearable-geometry/readLaceUpShoeEyelets";

/** A table prop with open eyelets for a separately authored lace. */
export namespace AutoMovieArchetypeLaceUpShoe {
  /**
   * Build a shoe resting on its sole at Y=0 with its toe toward +Z. The
   * `laceLeft` and `laceRight` circular apertures sit at the upper mouths of
   * the rear eyelets. Left is +X. The shoe has three pairs of open eyelets.
   *
   * @param params The scene identity and optional footprint in metres.
   * @param seed Selects the footprint dimensions left unbound by the author.
   * @returns The shoe and its named apertures, or independent sizing findings.
   */
  export function create(
    params: IParams = {},
    seed?: number,
  ): AutoMovieArchetype.IConstruction<Affordance, Dimension> {
    return createLaceUpShoeArchetype(params, seed);
  }

  /** The two rear eyelet apertures beside the tongue. */
  export type Affordance = "laceLeft" | "laceRight";

  /**
   * Locate both rear lace openings without constructing the shoe.
   *
   * @param params Footprint in metres. The model identifier is unused.
   * @param seed Same draw as {@link create} for omitted dimensions.
   * @returns Independently owned upper mouth centres in model metres, left
   *   toward +X, or sizing findings in length then width order.
   */
  export function eyelets(
    params: IParams = {},
    seed?: number,
  ): AutoMovieArchetype.IAdmission<Record<Affordance, IAutoMovieVector3>> {
    return readLaceUpShoeEyelets(params, seed);
  }

  /** Sole footprint dimensions in metres. */
  export type Dimension = "length" | "width";

  /** Footprint dimension choices and a unique scene identity. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Unique scene prop id. */
    id?: string;
  }
}
