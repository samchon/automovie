import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { KITCHEN_UTENSIL_REFERENCE } from "../../../internal/kitchen-utensil/KITCHEN_UTENSIL_REFERENCE";
import { KITCHEN_UTENSIL_UNITS } from "../../../internal/kitchen-utensil/KITCHEN_UTENSIL_UNITS";
import { createGrater } from "../../../internal/kitchen-utensil/createGrater";
import { createPeeler } from "../../../internal/kitchen-utensil/createPeeler";
import { createRollingPin } from "../../../internal/kitchen-utensil/createRollingPin";
import { createSpatula } from "../../../internal/kitchen-utensil/createSpatula";
import { createTongs } from "../../../internal/kitchen-utensil/createTongs";
import { createWhisk } from "../../../internal/kitchen-utensil/createWhisk";

/** Declares a peeler, a grater, a rolling pin, a spatula, a whisk and tongs. */
export namespace AutoMovieArchetypeKitchenUtensil {
  /**
   * Declare a kitchen utensil resting on the floor at Y zero.
   *
   * The `peeler`, `spatula`, `whisk` and `tongs` lie along `+Z`, the handle
   * end toward the origin; the `rollingPin` lies along `X`, its left handle
   * toward `+X`; the `grater` stands on its open base.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeKitchenUtensil.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKitchenUtensil.Affordance,
    AutoMovieArchetypeKitchenUtensil.Dimension
  > {
    switch (params.kind) {
      case "peeler":
        return createPeeler(params, seed);
      case "grater":
        return createGrater(params, seed);
      case "rollingPin":
        return createRollingPin(params, seed);
      case "spatula":
        return createSpatula(params, seed);
      case "whisk":
        return createWhisk(params, seed);
      case "tongs":
        return createTongs(params, seed);
    }
  }

  /**
   * The six kinds of utensil:
   *
   * - `peeler`: a Y-shaped peeler.
   * - `grater`: a box grater.
   * - `rollingPin`: a pin with a handle at each end.
   * - `spatula`: a slotted turner.
   * - `whisk`: a balloon whisk.
   * - `tongs`: a pair of spring tongs.
   */
  export type Kind =
    | "peeler"
    | "grater"
    | "rollingPin"
    | "spatula"
    | "whisk"
    | "tongs";

  /**
   * Places and controls:
   *
   * - `grip`: the handle of a peeler, spatula, whisk or the arms of tongs.
   * - `bladeEdge`: the peeler's blade.
   * - `topHandle`, `grateFace`, `base`: the grater's handle, perforated face
   *   and open foot.
   * - `leftHandle`, `rightHandle`, `barrel`: the rolling pin.
   * - `workingFace`: the spatula's blade or the whisk's crown.
   * - `leftArm`, `rightArm`: the tongs' arms. The left one closes to where the
   *   tips meet and the right one follows it.
   * - `leftTip`, `rightTip`: the gripping faces, which move with their arms.
   * - `tips`: the span between the open tips.
   */
  export type Affordance =
    | "grip"
    | "bladeEdge"
    | "topHandle"
    | "grateFace"
    | "base"
    | "leftHandle"
    | "rightHandle"
    | "barrel"
    | "workingFace"
    | "leftArm"
    | "rightArm"
    | "leftTip"
    | "rightTip"
    | "tips";

  /** The peeler's measurements, metres except `mass` in kilograms. */
  export type PeelerDimension =
    | "handleLength"
    | "handleDiameter"
    | "headLength"
    | "headWidth"
    | "bladeDepth"
    | "mass";

  /** The grater's measurements, metres except `mass` in kilograms. */
  export type GraterDimension =
    | "width"
    | "depth"
    | "height"
    | "wallThickness"
    | "holeWidth"
    | "holeHeight"
    | "handleRise"
    | "handleDiameter"
    | "mass";

  /** The rolling pin's measurements, metres except `mass` in kilograms. */
  export type RollingPinDimension =
    | "barrelLength"
    | "barrelDiameter"
    | "handleLength"
    | "handleDiameter"
    | "mass";

  /** The spatula's measurements, metres except `mass` in kilograms. */
  export type SpatulaDimension =
    | "handleLength"
    | "handleWidth"
    | "handleThickness"
    | "neckLength"
    | "bladeLength"
    | "bladeWidth"
    | "bladeThickness"
    | "mass";

  /** The whisk's measurements, metres except `mass` in kilograms. */
  export type WhiskDimension =
    | "handleLength"
    | "handleDiameter"
    | "headLength"
    | "headWidth"
    | "wireDiameter"
    | "mass";

  /** The tongs' measurements, metres except `mass` in kilograms. */
  export type TongsDimension =
    | "armLength"
    | "armWidth"
    | "armThickness"
    | "openWidth"
    | "mass";

  /**
   * Every measurement of any kind:
   *
   * - `handleLength`, `handleDiameter`, `handleWidth`, `handleThickness`,
   *   `handleRise`: handles.
   * - `headLength`, `headWidth`, `bladeDepth`: a peeler's head or a whisk's
   *   loops.
   * - `width`, `depth`, `height`, `wallThickness`: the grater's sheet.
   * - `holeWidth`, `holeHeight`: its openings.
   * - `barrelLength`, `barrelDiameter`: the rolling barrel.
   * - `neckLength`, `bladeLength`, `bladeWidth`, `bladeThickness`: the turner.
   * - `wireDiameter`: the whisk's wire.
   * - `armLength`, `armWidth`, `armThickness`, `openWidth`: the tongs.
   * - `mass`: the whole utensil.
   */
  export type Dimension =
    | PeelerDimension
    | GraterDimension
    | RollingPinDimension
    | SpatulaDimension
    | WhiskDimension
    | TongsDimension;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KITCHEN_UTENSIL_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    peeler: {},
    grater: {},
    rollingPin: {},
    spatula: {},
    whisk: {},
    tongs: {},
  };

  /** One authored layout of each kind; no product was measured for it. */
  export interface IReference {
    /** One authored peeler. */
    readonly peeler: Readonly<Record<PeelerDimension, number>>;

    /** One authored grater. */
    readonly grater: Readonly<Record<GraterDimension, number>>;

    /** One authored rolling pin. */
    readonly rollingPin: Readonly<Record<RollingPinDimension, number>>;

    /** One authored spatula. */
    readonly spatula: Readonly<Record<SpatulaDimension, number>>;

    /** One authored whisk. */
    readonly whisk: Readonly<Record<WhiskDimension, number>>;

    /** One authored pair of tongs. */
    readonly tongs: Readonly<Record<TongsDimension, number>>;
  }

  /**
   * One authored layout for each kind, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = KITCHEN_UTENSIL_REFERENCE;

  /** Source position and optional scene ID of any kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `kitchenUtensil`. */
    id?: string;
  }

  /** The peeler's parameters. */
  export interface IPeelerParams
    extends IShared,
      Record<PeelerDimension, number> {
    /** Selects the peeler. */
    kind: "peeler";
  }

  /** The grater's parameters. */
  export interface IGraterParams
    extends IShared,
      Record<GraterDimension, number> {
    /** Selects the grater. */
    kind: "grater";
  }

  /** The rolling pin's parameters. */
  export interface IRollingPinParams
    extends IShared,
      Record<RollingPinDimension, number> {
    /** Selects the rolling pin. */
    kind: "rollingPin";
  }

  /** The spatula's parameters. */
  export interface ISpatulaParams
    extends IShared,
      Record<SpatulaDimension, number> {
    /** Selects the spatula. */
    kind: "spatula";
  }

  /** The whisk's parameters. */
  export interface IWhiskParams
    extends IShared,
      Record<WhiskDimension, number> {
    /** Selects the whisk. */
    kind: "whisk";
  }

  /** The tongs' parameters. */
  export interface ITongsParams
    extends IShared,
      Record<TongsDimension, number> {
    /** Selects the tongs. */
    kind: "tongs";
  }

  /** Any kind's parameters. */
  export type IParams =
    | IPeelerParams
    | IGraterParams
    | IRollingPinParams
    | ISpatulaParams
    | IWhiskParams
    | ITongsParams;
}
