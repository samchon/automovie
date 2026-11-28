import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { createRefrigerator as createRefrigeratorImplementation } from "./internal/createRefrigerator";

/** Public operations for Auto Movie Archetype Refrigerator. */
export namespace AutoMovieArchetypeRefrigerator {
  /**
   * A wall-backed fridge-freezer with right-hinged doors, attached handles and
   * four shelf landing surfaces.
   *
   * The hollow cabinet and four shelves remain in
   * `ApplianceConstruction.refrigerator`; each door carries its handle. The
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
    params?: AutoMovieArchetypeRefrigerator.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRefrigerator.Affordance,
    AutoMovieArchetypeRefrigerator.Dimension
  > {
    return createRefrigeratorImplementation(params, seed);
  }

  /** The named contacts built by this producer. */
  export type Affordance =
    | "freezerDoor"
    | "freezerHandle"
    | "fridgeDoor"
    | "fridgeHandle"
    | `shelf${number}`;

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "depth" | "height" | "mass" | "pullHeight" | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
