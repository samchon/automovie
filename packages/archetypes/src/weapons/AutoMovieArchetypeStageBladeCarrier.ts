import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";
import { StageBladeCarrierRecipe } from "../internal/stage-prop-geometry/StageBladeCarrierRecipe";

import { createStageBladeCarrierArchetype } from "../internal/costume-fittings/createStageBladeCarrierArchetype";

/** Public operations for Auto Movie Archetype Stage Blade Carrier. */
export namespace AutoMovieArchetypeStageBladeCarrier {
  /**
   * Worn blade carrier silhouette.
   *
   * The classic digitized sheath forms stand upright from the base, with a
   * visible throat and wearer-facing hook. Both place their opening the same
   * way.
   *
   * @param params The scene id, optional display dimensions and this carrier's
   *   own fit options.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageBladeCarrier.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageBladeCarrier.Affordance,
    AutoMovieArchetypeStageBladeCarrier.Dimension
  > {
    return createStageBladeCarrierArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt` and
   * `mouth`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = StageBladeCarrierRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind = "scabbard" | "sheath";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeHolster.IParams,
    "id" | "length" | "width" | "thickness" | "mass"
  > {
    /** The profile with the required outline. */
    kind: Kind;
    /** A compatible historical display profile identifier. */
    blade?: AutoMovieArchetypeHolster.Blade;
  }
}
