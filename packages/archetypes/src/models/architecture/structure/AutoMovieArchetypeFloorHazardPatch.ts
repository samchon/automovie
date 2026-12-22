import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FLOOR_HAZARD_REFERENCE } from "../../../internal/floor-hazard-patch/FLOOR_HAZARD_REFERENCE";
import { FLOOR_HAZARD_UNITS } from "../../../internal/floor-hazard-patch/FLOOR_HAZARD_UNITS";
import { createFloorHazardPatchArchetype } from "../../../internal/floor-hazard-patch/createFloorHazardPatchArchetype";

/** Declares a puddle, a wet floor patch or the sign that warns of one. */
export namespace AutoMovieArchetypeFloorHazardPatch {
  /**
   * Declare water lying level on the floor inside a stated outline, or a wet
   * floor sign standing on it.
   *
   * The water weighs what its outline and thickness hold. The sign is a model of
   * its own, so a hand can carry it to the water: two panels lean together
   * under a cap with a carrying bar, one facing `+Z` and one `-Z`. The friction
   * of wet ground is not declared, since no surface material names water.
   *
   * @param params The kind, source location, an optional scene ID and that
   *   kind's sizes. A size of another kind is refused.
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

  /** The kinds that are water: rain outdoors, a spill or mopped floor indoors. */
  export type Water = "puddle" | "wetFloorPatch";

  /** Water, or the A-shaped sign set up beside it. */
  export type Kind = Water | "wetFloorSign";

  /** Every kind. */
  export const KINDS: readonly Kind[] = [
    "puddle",
    "wetFloorPatch",
    "wetFloorSign",
  ];

  /**
   * - `perimeter`: the water's surface inside the stated outline, `+Y` up.
   * - `center`: the water's surface over the centroid of its volume, `+Y` up.
   * - `signGrip`: the sign's carrying bar along `+X`, `+Y` up.
   */
  export type Affordance = "perimeter" | "center" | "signGrip";

  /**
   * The water's `thickness`, or the sign's `width`, `height` up to the middle of
   * its bar, `spread` between its feet and `panel` thickness, all metres, and
   * the `mass` in kilograms: stated for the sign, computed for water.
   */
  export type Dimension =
    | "thickness"
    | "width"
    | "height"
    | "spread"
    | "panel"
    | "mass";

  /** Metres for lengths, kilograms for mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FLOOR_HAZARD_UNITS;

  /** A point of the outline on the floor, metres. */
  export interface IPoint {
    /** Across, left positive. */
    x: number;

    /** Forward positive. */
    z: number;
  }

  /** The water's outline and thickness. */
  export interface IWater {
    /** The outline round the water, at least three points in order. */
    footprint: readonly IPoint[];

    /** Depth of the water above the floor, metres. */
    thickness: number;
  }

  /** The sign's sizes, metres, and its mass, kilograms. */
  export type ISign = Record<
    "width" | "height" | "spread" | "panel" | "mass",
    number
  >;

  /** The sizes one kind states. */
  export type IReference<K extends Kind> = K extends Water ? IWater : ISign;

  /** What every kind states. */
  export interface IBase {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `floorHazard`. */
    id?: string;
  }

  /** The kind, location, outline and thickness of water. */
  export interface IWaterParams extends IBase, IWater {
    /** Which water. */
    kind: Water;
  }

  /** The location and sizes of a sign. */
  export type ISignParams = IBase &
    ISign & {
      /** The sign. */
      kind: "wetFloorSign";
    };

  /** Water or a sign. */
  export type IParams = IWaterParams | ISignParams;

  /** No measured range was read; every value is stated. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { puddle: {}, wetFloorPatch: {}, wetFloorSign: {} };

  /** One authored layout of each kind, not measured from any. */
  export const REFERENCE: { readonly [K in Kind]: IReference<K> } =
    FLOOR_HAZARD_REFERENCE;
}
