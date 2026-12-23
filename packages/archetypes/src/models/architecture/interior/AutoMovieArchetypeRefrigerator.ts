import type { AutoMovieArchetypeAppliance } from "./AutoMovieArchetypeAppliance";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import { createRefrigeratorArchetype } from "../../../internal/cabinet-and-appliance/createRefrigeratorArchetype";

/** Public operations for Auto Movie Archetype Refrigerator. */
export namespace AutoMovieArchetypeRefrigerator {
  /**
   * A wall-backed fridge-freezer with right-hinged doors, attached handles and
   * four shelf landing surfaces.
   *
   * Fridge and freezer are open rooms behind their doors, with a divider between
   * them; each door carries its handle on two mounts. The
   * fixture is centred on X, with its back at Z = 0 and its front towards +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRefrigerator.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRefrigerator.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  > {
    return createRefrigeratorArchetype(params, seed);
  }

  /**
   * The affordance ids. The fridge-freezer faces `+Z` with its back at `Z = 0`,
   * the freezer's room 87/302 of the height inside and the fridge's above it:
   *
   * - `fridgeDoor`, `freezerDoor`: each door's hinge on its `+X` edge in the
   *   door's front plane, halfway up the door, its `+Y` the vertical axis and
   *   its `+X` along the leaf toward `-X`. Each opens up to 90 degrees toward
   *   `+Z` and carries its leaf and handle bar.
   * - `fridgeHandle`, `freezerHandle`: each door's handle bar near its free `-X`
   *   edge, standing 4 cm out from the door, a handle one hand pulls in a power
   *   grip; any turn about it is the same grasp. The fridge's sits at
   *   `pullHeight`, the freezer's bar ends at the freezer door's top. Each frame
   *   is at the bar's middle and has
   *   `+X` up the bar and `+Y` along `+Z`, and rides its door.
   * - `shelf1` to `shelf4`: the fridge's glass shelves from the bottom up, at
   *   even steps inside it, each an unrotated stack-top with `+Y` up whose
   *   footprint is the inside width by the shelf's depth, where food is set.
   */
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
    readonly location: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}
