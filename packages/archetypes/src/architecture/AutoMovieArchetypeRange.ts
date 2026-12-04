import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeAppliance } from "./AutoMovieArchetypeAppliance";
import { APPLIANCE_BANDS } from "./constants/APPLIANCE_BANDS";
import { ApplianceConstruction } from "../internal/cabinet-and-appliance/ApplianceConstruction";
import { FixtureDraw } from "../internal/mounted-fixtures/FixtureDraw";

/** Public operations for Auto Movie Archetype Range. */
export namespace AutoMovieArchetypeRange {
  /**
   * A freestanding range with a cooktop and four pan landing surfaces.
   *
   * The hob carries the four load surfaces; the visible oven door and knobs
   * carry no motion contacts. The fixture is centred on X, with its back at Z =
   * 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeRange.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRange.Affordance,
    AutoMovieArchetypeRange.Dimension
  > {
    return FixtureDraw.installed<
      AutoMovieArchetypeRange.Affordance,
      AutoMovieArchetypeAppliance.Dimension
    >(
      "appliance",
      "cooker",
      FixtureDraw.appliance,
      APPLIANCE_BANDS.cooker,
      APPLIANCE_BANDS,
      params,
      seed,
      ApplianceConstruction.cooker,
    );
  }

  /**
   * The affordance ids, each an unrotated stack-top with `+Y` up at the hob's
   * `height`, where a pan is set. The range faces `+Z` with its back at `Z =
   * 0`:
   *
   * - `top`: the whole hob at its centre, its footprint the `width` by the body
   *   behind the oven door.
   * - `zone1` to `zone4`: the cooking zones at the centres of the hob's quarters,
   *   their footprints squares of the zones' diameters, 145, 145, 180 and 210
   *   mm: `zone1` front left (`-X`), `zone2` front right (`+X`), `zone3` back
   *   left and `zone4` back right, as a cook facing the range sees them.
   */
  export type Affordance = "top" | `zone${number}`;

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
