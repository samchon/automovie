import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareWateringCanPart } from "../../../internal/container-parts/declareWateringCanPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { WATERING_CAN_BUILD } from "../../../internal/watering-can/WATERING_CAN_BUILD";
import { WATERING_CAN_COLORS } from "../../../internal/watering-can/WATERING_CAN_COLORS";
import { WATERING_CAN_REFERENCE } from "../../../internal/watering-can/WATERING_CAN_REFERENCE";
import { WATERING_CAN_UNITS } from "../../../internal/watering-can/WATERING_CAN_UNITS";
import { createWateringCanArchetype } from "../../../internal/watering-can/createWateringCanArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePourVessel } from "./AutoMovieArchetypePourVessel";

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
   * With a `stream` stated, the channel `pouring`, a share of its flow and 0 at rest, lets
   * water out of the rose, one even thread from each hole.
   *
   * @param params Source location, optional scene ID and the authored
   *   dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWateringCan.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWateringCan.Affordance,
    AutoMovieArchetypeWateringCan.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createWateringCanArchetype(own, seed),
      detail,
      PROP_DETAILS.wateringCan,
    );
  }

  /**
   * Places of the can:
   *
   * - `rearGrip`: the upright bar at the back, gripped from behind.
   * - `topGrip`: the bar over the cover, running along `Z`, taken from above.
   * - `mouth`: the mouth at the end of the spout, pointing along it.
   * - `roseHead`: the face of the rose, pointing along the spout.
   * - `fillMouth`: the round opening in the cover, `+Y` into the can.
   */
  export type Affordance =
    | "rearGrip"
    | "topGrip"
    | "mouth"
    | "roseHead"
    | "fillMouth";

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
   *   Either is checked only where it is stated.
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
   * `outletHalf`. The inside of the spout must cover both upper corners of the outlet.
   */
  export type Dimension =
    | AuthoredDimension
    | "bodyRadius"
    | "outletSide"
    | "outletHalf"
    | "rootBore"
    | "chordHeight"
    | "halfChord"
    | "cornerAngle"
    | "cornerRise";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WATERING_CAN_UNITS;

  /** No dimension has a measured range; the author states every value. */
  export const BANDS: Readonly<Record<never, IAutoMovieModelBand>> = {};

  /**
   * One can for display and for callers without a measured specimen. Its sizes
   * are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: Readonly<Record<AuthoredDimension, number>> =
    WATERING_CAN_REFERENCE;

  /** What of the can has a colour of its own. */
  export type Colored = keyof typeof WATERING_CAN_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = WATERING_CAN_COLORS;

  /** The rose's face and the holes in it, a square grid of them. */
  export interface IBuild {
    /**
     * How many rows there are, and as many columns.
     *
     * @type uint32
     * @minimum 1
     */
    rows: number;

    /** The outer rows' middles off the face's middle, of its radius. */
    reach: number;

    /** A hole's radius, of the face's radius. */
    hole: number;

    /** The face's thickness, of the can's wall. */
    face: number;
  }

  /** The water that leaves the rose, all its holes together. */
  export interface IStream extends AutoMovieArchetypePourVessel.IStream {
    /** Its color, as `#rrggbb`. */
    color: string;
  }

  /** The estimated face and holes. */
  export const BUILD: Readonly<IBuild> = WATERING_CAN_BUILD;

  /** The sizes of the holder's hand, which a can may go without. */
  export type HandDimension = "gripLength" | "gripClearance";

  /** Source location, optional scene ID and the authored dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<Exclude<AuthoredDimension, HandDimension>, number>,
      Partial<Record<HandDimension, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wateringCan`. */
    id?: string;

    /** How the rose is pierced, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** The water that leaves the rose. Absent, nothing pours. */
    stream?: IStream;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, matter and mass of a can. Absent sizes are those of {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<AuthoredDimension, HandDimension | "mass">, PartMeasure>>
    > {
    /** Matter of the whole can; plastic when absent. */
    readonly matter?: IObjectPart.Matter;

    /** How the rose is pierced, over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** The water that leaves the rose by the channel `pouring`. Absent, nothing pours. */
    readonly stream?: IStream;

    /**
     * Mass of the empty can, kilograms. Absent, the default can has the mass of
     * {@link REFERENCE} and any other one weighs by its walls.
     */
    readonly kg?: number;
  }

  /**
   * Declare an empty can standing on the origin, its spout toward `+Z`.
   *
   * It has `rest`, `inside` and the places of {@link Affordance}.
   *
   * @param params What differs from the default can.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWateringCanPart(params);
  }
}
