import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeAppliance } from "./AutoMovieArchetypeAppliance";
import { APPLIANCE_BANDS } from "./constants/APPLIANCE_BANDS";
import { ApplianceConstruction } from "../internal/cabinet-and-appliance/ApplianceConstruction";
import { FixtureDraw } from "../internal/mounted-fixtures/FixtureDraw";

/** Public operations for Auto Movie Archetype Microwave. */
export namespace AutoMovieArchetypeMicrowave {
  /**
   * A countertop microwave with a cavity floor, a top support and a left-hinged
   * door.
   *
   * The cavity floor and cabinet top retain their stack contacts. The door
   * carries no travel because the measured source gives no opening angle. The
   * fixture is centred on X, with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeMicrowave.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeMicrowave.Affordance,
    AutoMovieArchetypeMicrowave.Dimension
  > {
    return FixtureDraw.installed<
      AutoMovieArchetypeMicrowave.Affordance,
      AutoMovieArchetypeAppliance.Dimension
    >(
      "appliance",
      "microwave",
      FixtureDraw.appliance,
      APPLIANCE_BANDS.microwave,
      APPLIANCE_BANDS,
      params,
      seed,
      ApplianceConstruction.microwave,
    );
  }

  /**
   * The affordance ids. The microwave faces `+Z` with its back at `Z = 0`, the
   * cavity on the `-X` side and the control panel on the `+X` side:
   *
   * - `door`: the door's hinge on the front's `-X` edge, halfway up, its `+Y` the
   *   vertical axis and its `+X` along the leaf toward `+X`. It states no
   *   travel, since the maker gives no opening angle, so the door stays shut.
   * - `floor`: the cavity's floor at its centre, a stack-top where a dish is set
   *   inside, unrotated with `+Y` up, its footprint the cavity's width
   *   (`cavityWidth`) by depth (`cavityDepth`).
   * - `top`: the cabinet's top at its centre, a stack-top where something is set
   *   on the microwave, its footprint the whole `width` by `depth`.
   */
  export type Affordance = "door" | "floor" | "top";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "cavityDepth"
    | "cavityHeight"
    | "cavityWidth"
    | "depth"
    | "height"
    | "mass"
    | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
