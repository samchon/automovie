import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BEVERAGE_SINGLE_USE_REFERENCE } from "../../../internal/beverage-single-use/BEVERAGE_SINGLE_USE_REFERENCE";
import { BEVERAGE_SINGLE_USE_UNITS } from "../../../internal/beverage-single-use/BEVERAGE_SINGLE_USE_UNITS";
import { createBeverageCan } from "../../../internal/beverage-single-use/createBeverageCan";
import { createTakeawayCup } from "../../../internal/beverage-single-use/createTakeawayCup";

/** Declares a lidded takeaway cup and a drink can with a pull tab. */
export namespace AutoMovieArchetypeBeverageSingleUse {
  /**
   * Declare a disposable drink container standing on its base at Y zero.
   *
   * The `takeawayCup` kind is a hollow tapered paper cup with a heat sleeve and
   * a lid whose raised spout stands toward `+Z`; `straw` adds a straw through
   * the lid. The `beverageCan` kind is a hollow, sealed can. Its opening lies
   * toward `+Z` and the finger end of its pull tab toward `-Z`; lifting the tab
   * folds the opening's flap down into the can.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBeverageSingleUse.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBeverageSingleUse.Affordance,
    AutoMovieArchetypeBeverageSingleUse.Dimension
  > {
    return params.kind === "takeawayCup"
      ? createTakeawayCup(params, seed)
      : createBeverageCan(params, seed);
  }

  /**
   * The two kinds of drink container:
   *
   * - `takeawayCup`: a lidded paper coffee cup with a heat sleeve.
   * - `beverageCan`: an aluminium drink can.
   */
  export type Kind = "takeawayCup" | "beverageCan";

  /**
   * Places and controls:
   *
   * - `body`: the grip round the sleeve or the can.
   * - `lip`: where the mouth drinks, facing up: the cup's spout or the can's rim
   *   beside its opening.
   * - `lidRim`: the top of the lid or the can's rim, facing up.
   * - `strawTip`: a cup's straw end, present with a straw.
   * - `pullTab`: a can's tab, a hinge that lifts its finger end.
   * - `tabEdge`: the finger end of the tab, facing out along it.
   * - `mouthFlap`: the flap of the can's opening, which follows the tab.
   */
  export type Affordance =
    | "body"
    | "lip"
    | "lidRim"
    | "strawTip"
    | "pullTab"
    | "tabEdge"
    | "mouthFlap";

  /** The cup's measurements, metres except `mass` in kilograms. */
  export type CupDimension =
    | "rimDiameter"
    | "upperDiameter"
    | "lowerDiameter"
    | "baseDiameter"
    | "height"
    | "wallThickness"
    | "sleeveBase"
    | "sleeveHeight"
    | "sleeveThickness"
    | "lidHeight"
    | "sipDiameter"
    | "mass";

  /** The can's measurements, metres except `mass` in kilograms. */
  export type CanDimension =
    | "diameter"
    | "neckDiameter"
    | "height"
    | "shoulderHeight"
    | "recessDepth"
    | "wallThickness"
    | "tabLength"
    | "tabWidth"
    | "tabThickness"
    | "mass";

  /**
   * Every measurement of either kind:
   *
   * - `rimDiameter`, `baseDiameter`: the cup's outer diameters at rim and base.
   * - `lowerDiameter`, `upperDiameter`: the cup's outer diameters at the foot
   *   and top of the sleeve.
   * - `height`: the cup's rim above its base, or the can's rim above its base.
   * - `wallThickness`: the wall's thickness.
   * - `sleeveBase`, `sleeveHeight`, `sleeveThickness`: the sleeve.
   * - `lidHeight`, `sipDiameter`: the lid and its sip hole.
   * - `strawLength`, `strawDiameter`: the optional straw.
   * - `diameter`, `neckDiameter`: the can's body and its narrowed ends.
   * - `shoulderHeight`: the height of each taper of the can.
   * - `recessDepth`: the lid below the can's rim.
   * - `tabLength`, `tabWidth`, `tabThickness`: the pull tab.
   * - `mass`: the empty container.
   */
  export type Dimension =
    | CupDimension
    | CanDimension
    | "strawLength"
    | "strawDiameter";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BEVERAGE_SINGLE_USE_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { takeawayCup: {}, beverageCan: {} };

  /** One authored layout of each kind; no product was measured for it. */
  export interface IReference {
    /** One authored layout of the cup. */
    readonly takeawayCup: Readonly<Record<CupDimension, number>>;

    /** One authored layout of the can. */
    readonly beverageCan: Readonly<Record<CanDimension, number>>;
  }

  /**
   * One authored layout for each kind, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = BEVERAGE_SINGLE_USE_REFERENCE;

  /** The straw of a cup, on its floor and through the middle of its lid. */
  export interface IStraw {
    /** Whole length, metres. */
    length: number;

    /** Outer diameter, metres. */
    diameter: number;
  }

  /** The cup's or the can's parameters. */
  export type IParams = ICupParams | ICanParams;

  /** The takeaway cup's parameters. */
  export interface ICupParams extends Record<CupDimension, number> {
    /** Selects the takeaway cup. */
    kind: "takeawayCup";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `takeawayCup`. */
    id?: string;

    /** Adds a straw through the lid. Absent, the cup has none. */
    straw?: IStraw;
  }

  /** The beverage can's parameters. */
  export interface ICanParams extends Record<CanDimension, number> {
    /** Selects the beverage can. */
    kind: "beverageCan";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `beverageCan`. */
    id?: string;
  }
}
