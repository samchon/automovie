import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { LIGHT_COLORS } from "../../../internal/practical-lighting/LIGHT_COLORS";
import { createStandingLampArchetype } from "../../../internal/practical-lighting/createStandingLampArchetype";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares a freestanding table or floor lamp with a socket inside its shade. */
export namespace AutoMovieArchetypeStandingLamp {
  /**
   * Declare a round base at Y zero, an upright stem and a hollow shade open
   * above and below, carried by wires at the stem's top.
   *
   * The `light` socket points `+Y` from the top of the stem, inside the shade.
   * The `grip` lies on the stem halfway between base and shade and faces `-X`.
   *
   * @param params Source location, required table or floor kind, optional
   *   scene ID and applicable measurements. Table lamps require an explicit
   *   mass, and a `specimen` every size. The ID defaults to `light`.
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

  /** Stem `grip` below the shade and upward `light` at the top of the stem. */
  export type Affordance = "grip" | "light";

  /** Shared standing-lamp geometry inputs in metres. */
  export interface IBaseParams {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /**
     * `published`, the default, takes the maker's sizes; `specimen` the
     * author's, who then states each of them.
     */
    size?: AutoMovieArchetypeLight.Size;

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

    /** Thickness of the shade's wall in metres. */
    wall?: number;

    /** Thickness of the base plate in metres. */
    plate?: number;

    /** Diameter of the stem in metres. */
    post?: number;

    /** Diameter of the wires that carry the shade in metres; 0.003 when absent. */
    spoke?: number;

    /** Number of those wires, evenly round the stem; 3 when absent. */
    spokes?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the shade within the lamp's mass in kilograms. */
    shadeMass?: number;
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

  /** The metal of base, stem and wires, and the shade. */
  export type Colored = "metal" | "shade";

  /** A standing lamp's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> =
    LIGHT_COLORS.standing;

  /** The two accepted standing forms in table-then-floor order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    tableLamp: true,
    floorLamp: true,
  });
}
