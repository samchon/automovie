import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { createStageHolsterArchetype } from "../../internal/stage-prop-geometry/createStageHolsterArchetype";
import type { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";

/** Declares a holster that is worn on a belt. */
export namespace AutoMovieArchetypeStageHolster {
  /**
   * Worn belt holster silhouette.
   *
   * A separate carrier with a raised or lowered socket and a wearer-facing belt
   * hook.
   *
   * @param params Source location, scene id, ride choice and authored pouch,
   *   loop and mass dimensions.
   * @param seed Resolves an omitted ride selection.
   * @returns The belt holster model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageHolster.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageHolster.Affordance,
    AutoMovieArchetypeStageHolster.Dimension
  > {
    return createStageHolsterArchetype(params, seed);
  }

  /**
   * The shared carrier draw dimensions, in metres unless kilograms or degrees.
   */
  export type Dimension = AutoMovieArchetypeHolster.Dimension;

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt`,
   * `socket` and, with a `strap`, `snap`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /** Source location, model identity, dimensions and ride selection. */
  export interface IParams extends Pick<
    AutoMovieArchetypeHolster.IHolsterParams,
    | "location"
    | "id"
    | "color"
    | "depth"
    | "width"
    | "thickness"
    | "wall"
    | "exposed"
    | "loopThickness"
    | "loopHeight"
    | "loopWidth"
    | "mass"
    | "strap"
  > {
    /** A ride height from Safariland's catalogue. */
    model?: AutoMovieArchetypeHolster.Ride;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<AutoMovieArchetypeHolster.Ride>({
      midRide: true,
      lowRide: true,
      highRide: true,
    }),
  } as const;
}
