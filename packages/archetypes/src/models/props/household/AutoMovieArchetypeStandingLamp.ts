import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createStandingLampArchetype } from "../../../internal/practical-lighting/createStandingLampArchetype";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares a freestanding table or floor lamp with a socket inside its shade. */
export namespace AutoMovieArchetypeStandingLamp {
  /**
   * Declare a round base at Y zero, an upright stem and a shade.
   *
   * The `light` socket points `+Y` from the top of the stem. The `grip` lies
   * halfway up the shade and faces `-X`.
   *
   * @param params Source location, required table or floor kind, optional
   *   scene ID and applicable measurements. Table lamps require an explicit
   *   mass. The ID defaults to `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeStandingLamp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStandingLamp.Affordance,
    AutoMovieArchetypeStandingLamp.Dimension
  > {
    return createStandingLampArchetype(params, seed);
  }

  /**
   * The kinds, each with its own construction and bands:
   *
   * - `tableLamp`: a freestanding table lamp.
   * - `floorLamp`: a freestanding floor lamp.
   */
  export type Kind = "tableLamp" | "floorLamp";

  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;

  /** Side shade `grip` and upward `light` at the top of the stem. */
  export type Affordance = "grip" | "light";

  /** Shared standing-lamp geometry inputs in metres. */
  export interface IBaseParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /** Overall lamp height in metres. */
    overall?: number;

    /** Stem height to the lampholder socket in metres. */
    stem?: number;

    /** Base plate diameter in metres. */
    base?: number;

    /** Shade axial height in metres. */
    height?: number;

    /** Shade diameter in metres. */
    shade?: number;
  }

  /**
   * Source location, standing form, optional scene ID and applicable
   * measurements. Table lamps require an explicit total mass in kilograms.
   */
  export type IParams =
    | (IBaseParams & {
        /** Freestanding table lamp form. */
        kind: "tableLamp";

        /** Total table lamp mass in kilograms. */
        mass: number;
      })
    | (IBaseParams & {
        /** Freestanding floor lamp form. */
        kind: "floorLamp";

        /** Optional total floor lamp mass override in kilograms. */
        mass?: number;
      });

  /** The two accepted standing forms in table-then-floor order. */
  export const KINDS: readonly Kind[] = ["tableLamp", "floorLamp"];
}
