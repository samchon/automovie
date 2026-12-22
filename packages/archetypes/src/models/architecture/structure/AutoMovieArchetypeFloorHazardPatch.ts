import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FLOOR_HAZARD_REFERENCE } from "../../../internal/floor-hazard-patch/FLOOR_HAZARD_REFERENCE";
import { FLOOR_HAZARD_UNITS } from "../../../internal/floor-hazard-patch/FLOOR_HAZARD_UNITS";
import { createFloorHazardPatchArchetype } from "../../../internal/floor-hazard-patch/createFloorHazardPatchArchetype";

/** Declares a puddle or a wet floor patch, with an optional folding sign. */
export namespace AutoMovieArchetypeFloorHazardPatch {
  /**
   * Declare water lying flat on the floor inside the stated polygon.
   *
   * The sign, when stated, is two leaning panels meeting at an apex, standing
   * where `signX` and `signZ` put it, with a grip on the apex. The friction of
   * wet ground is not declared: no material names water.
   *
   * @param params The kind, source location, footprint, thickness and water
   *   mass, an optional scene ID and an optional sign.
   * @param seed Compiler seed, unused: every value is stated.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFloorHazardPatch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFloorHazardPatch.Affordance,
    AutoMovieArchetypeFloorHazardPatch.Dimension
  > {
    return createFloorHazardPatchArchetype(params, seed);
  }

  /** `puddle` outdoors, `wetFloorPatch` a spill or mopped floor indoors. */
  export type Kind = "puddle" | "wetFloorPatch";

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["puddle", "wetFloorPatch"];

  /**
   * - `perimeter`: the patch's surface as the stated polygon, `+Y` up.
   * - `center`: the surface at the middle of the footprint's bounds.
   * - `signGrip`: with a sign, the apex a hand picks it up by.
   */
  export type Affordance = "perimeter" | "center" | "signGrip";

  /**
   * The water's `thickness` and `mass`; with a sign its `signWidth`, `signHeight`,
   * foot spread `signSpread`, panel thickness `signPanel`, place `signX` and
   * `signZ` and `signMass`. Metres but the two masses in kilograms.
   */
  export type Dimension =
    | "thickness"
    | "mass"
    | "signWidth"
    | "signHeight"
    | "signSpread"
    | "signPanel"
    | "signX"
    | "signZ"
    | "signMass";

  /** Metres for lengths, kilograms for masses. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FLOOR_HAZARD_UNITS;

  /** A point of the footprint on the floor, metres. */
  export interface IPoint {
    /** Across, left positive. */
    x: number;

    /** Forward positive. */
    z: number;
  }

  /** The dimensions of a folding wet-floor sign, metres and kilograms. */
  export interface ISign {
    signWidth: number;
    signHeight: number;
    signSpread: number;
    signPanel: number;
    signX: number;
    signZ: number;
    signMass: number;
  }

  /** A patch's footprint, thickness and water mass. */
  export interface IReference {
    /** The polygon round the water, at least three points in order. */
    footprint: readonly IPoint[];
    thickness: number;
    mass: number;
  }

  /** The kind, location, footprint, sizes and optional sign. */
  export interface IParams extends IReference {
    /** Which patch. */
    kind: Kind;

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `floorHazard`. */
    id?: string;

    /** The folding sign; absent, the patch has none. */
    sign?: ISign;
  }

  /** No measured range was read; every value is stated. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { puddle: {}, wetFloorPatch: {} };

  /** One authored footprint of each kind, not measured from a spill. */
  export const REFERENCE: Readonly<Record<Kind, IReference>> =
    FLOOR_HAZARD_REFERENCE;
}
