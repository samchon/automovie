import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createLanternArchetype } from "../../../internal/practical-lighting/createLanternArchetype";
import type { AutoMovieArchetypeLight } from "../household/AutoMovieArchetypeLight";

/**
 * Declares a hurricane lantern with a fixed raised bail and upward burner
 * socket.
 */
export namespace AutoMovieArchetypeLantern {
  /**
   * Declare a hurricane lantern standing at model Y zero with its bail raised.
   *
   * The `grip` and `hook` share the bail wire centre. The upward `light` socket
   * is at the burner below the translucent globe.
   *
   * @param params Source location, optional scene ID, explicit fount height
   *   and bail wire diameter, and optional overrides within the Dietz bands.
   *   The ID defaults to `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeLantern.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLantern.Affordance,
    AutoMovieArchetypeLantern.Dimension
  > {
    return createLanternArchetype(params, seed);
  }

  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;

  /** An upper bail `grip` and `hook`, plus upward `light` at the globe base. */
  export type Affordance = "grip" | "hook" | "light";

  /**
   * Source location, optional ID, explicit fount height and bail wire diameter
   * in metres, and optional Dietz band overrides.
   */
  export interface IParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /** Globe axial height in metres. */
    height?: number;

    /** Globe lower diameter in metres. */
    shade?: number;

    /** Body height to the top of the cap in metres. */
    overall?: number;

    /** Fount base diameter in metres. */
    base?: number;

    /** Height to the top of the raised bail wire in metres. */
    bail?: number;

    /** Total lantern mass in kilograms. */
    mass?: number;

    /** Burner fount height in metres. */
    fount: number;

    /** Bail wire diameter in metres. */
    wire: number;
  }
}
