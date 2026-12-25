import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createStageBladeCarrierArchetype } from "../../internal/costume-fittings/createStageBladeCarrierArchetype";
import { STAGE_BLADE_CARRIER_KINDS } from "../../internal/stage-prop-geometry/STAGE_BLADE_CARRIER_KINDS";
import type { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";

/** Declares a scabbard or a sheath that is worn. */
export namespace AutoMovieArchetypeStageBladeCarrier {
  /**
   * Worn blade carrier silhouette.
   *
   * The scabbard and sheath forms stand upright from the chape, with a lipped
   * metal throat and wearer-facing hook. Both place their opening the same way.
   *
   * @param params Source location, scene id, kind, blade choice and authored
   *   dimensions.
   * @param seed Resolves omitted eligible blade selections.
   * @returns The blade carrier model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStageBladeCarrier.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageBladeCarrier.Affordance,
    AutoMovieArchetypeStageBladeCarrier.Dimension
  > {
    return createStageBladeCarrierArchetype(params, seed);
  }

  /**
   * The shared carrier draw dimensions, in metres unless kilograms or degrees.
   */
  export type Dimension = AutoMovieArchetypeHolster.Dimension;

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt` and
   * `mouth`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = STAGE_BLADE_CARRIER_KINDS;

  /** The selected profile within this form. */
  export type Kind = "scabbard" | "sheath";

  /** Source location, model identity, dimensions and blade selection. */
  export interface IParams extends Pick<
    AutoMovieArchetypeHolster.IParams,
    | "location"
    | "id"
    | "length"
    | "width"
    | "thickness"
    | "wall"
    | "throat"
    | "throatLip"
    | "mass"
  > {
    /** The profile with the required outline. */
    kind: Kind;
    /** A compatible historical display profile identifier. */
    blade?: AutoMovieArchetypeHolster.Blade;

    /** What differs from the kind's `AutoMovieArchetypeHolster.COLORS`, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<AutoMovieArchetypeHolster.BladeCarrierColored, string>>>;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
