import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createPendantLampArchetype } from "../../../internal/practical-lighting/createPendantLampArchetype";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares a suspended lamp with a ceiling hook and downward shade socket. */
export namespace AutoMovieArchetypePendantLamp {
  /**
   * Declare a pendant suspended from a ceiling hook at the model origin.
   *
   * The cord runs along `-Y`. The shade's `light` socket points down from its
   * mouth at the combined cord and shade depth.
   *
   * @param params Source location, optional scene ID, authored mass and
   *   optional cord drop, shade diameter or shade height within their bands.
   *   The ID defaults to `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePendantLamp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePendantLamp.Affordance,
    AutoMovieArchetypePendantLamp.Dimension
  > {
    return createPendantLampArchetype(params, seed);
  }

  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;

  /** Ceiling `hook`, side shade `grip` and downward `light` at the mouth. */
  export type Affordance = "grip" | "hook" | "light";

  /**
   * Source location, optional ID, authored mass in kilograms, and optional
   * cord drop, shade height and shade diameter in metres.
   */
  export interface IParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /** Shade axial height in metres. */
    height?: number;

    /** Shade diameter in metres. */
    shade?: number;

    /** Cord drop from the ceiling hook to the shade top in metres. */
    cord?: number;

    /** Total pendant mass in kilograms. */
    mass: number;
  }
}
