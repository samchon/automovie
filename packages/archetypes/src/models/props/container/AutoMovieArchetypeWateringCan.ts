import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { WATERING_CAN_REFERENCE } from "../../../internal/watering-can/WATERING_CAN_REFERENCE";
import { WATERING_CAN_UNITS } from "../../../internal/watering-can/WATERING_CAN_UNITS";
import { createWateringCanArchetype } from "../../../internal/watering-can/createWateringCanArchetype";

/** Declares a watering can with two handles, an inclined spout and a rose. */
export namespace AutoMovieArchetypeWateringCan {
  /**
   * Declare a watering can standing on its floor at Y zero, its spout toward
   * `+Z` and its rear handle toward `-Z`.
   *
   * The open body carries a flat cover with a round fill opening. The spout
   * leaves the body at `spoutRootHeight`, meets its round wall all about the
   * outlet, and runs straight to its end `spoutRise` higher and `spoutReach`
   * farther out, where it carries a rose.
   *
   * @param params Source location, optional scene ID and the authored
   *   dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWateringCan.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWateringCan.Affordance,
    AutoMovieArchetypeWateringCan.Dimension
  > {
    return createWateringCanArchetype(params, seed);
  }

  /**
   * Places of the can:
   *
   * - `rearHandle`: the upright bar at the back, gripped from behind.
   * - `topHandle`: the bar over the cover, running along `Z`, taken from above.
   * - `mouth`: the mouth at the end of the spout, pointing along it.
   * - `roseHead`: the face of the rose, pointing along the spout.
   * - `fillOpening`: the round opening in the cover, `+Y` into the can.
   */
  export type Affordance =
    | "rearHandle"
    | "topHandle"
    | "mouth"
    | "roseHead"
    | "fillOpening";

  /**
   * Authored measurements, metres except `mass` in kilograms:
   *
   * - `bodyDiameter`, `bodyHeight`: the round reservoir.
   * - `wallThickness`: the wall, floor, cover and spout wall.
   * - `fillDiameter`: the fill opening.
   * - `spoutRootHeight`: the height where the spout leaves the body.
   * - `spoutRise`, `spoutReach`: the middle of the spout's end above that
   *   height and out from the body.
   * - `spoutRootDiameter`, `spoutTipDiameter`: the spout's two ends.
   * - `roseDiameter`, `roseLength`: the rose on the spout's end.
   * - `handleDiameter`: each handle bar.
   * - `rearHandleReach`: how far the rear bar stands off the body.
   * - `rearHandleTop`, `rearHandleBottom`: the rear handle's two heights.
   * - `topHandleRise`: the top bar above the body's height.
   * - `topHandleSpan`: the distance between the top handle's two feet.
   * - `gripLength`: the straight bar the holder's hand needs on either handle.
   * - `gripClearance`: the room the holder's fingers need behind either bar.
   * - `mass`: the empty can.
   */
  export type AuthoredDimension =
    | "bodyDiameter"
    | "bodyHeight"
    | "wallThickness"
    | "fillDiameter"
    | "spoutRootHeight"
    | "spoutRise"
    | "spoutReach"
    | "spoutRootDiameter"
    | "spoutTipDiameter"
    | "roseDiameter"
    | "roseLength"
    | "handleDiameter"
    | "rearHandleReach"
    | "rearHandleTop"
    | "rearHandleBottom"
    | "topHandleRise"
    | "topHandleSpan"
    | "gripLength"
    | "gripClearance"
    | "mass";

  /**
   * Every measurement: the authored ones, and what the compiler reads of the
   * outlet behind the spout, the body's radius, `bodyRadius`, the outlet's edge
   * in degrees from the can's side, `outletSide`, and half its width,
   * `outletHalf`.
   */
  export type Dimension =
    | AuthoredDimension
    | "bodyRadius"
    | "outletSide"
    | "outletHalf";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WATERING_CAN_UNITS;

  /** No dimension has a measured range; every value is authored. */
  export const BANDS: Readonly<Record<never, IAutoMovieModelBand>> = {};

  /**
   * One authored can for display and for callers without a measured specimen.
   * Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: Readonly<Record<AuthoredDimension, number>> =
    WATERING_CAN_REFERENCE;

  /** Source location, optional scene ID and the authored dimensions. */
  export interface IParams extends Record<AuthoredDimension, number> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wateringCan`. */
    id?: string;
  }
}
