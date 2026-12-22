import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BAR_HOSPITALITY_REFERENCE } from "../../../internal/bar-hospitality/BAR_HOSPITALITY_REFERENCE";
import { BAR_HOSPITALITY_UNITS } from "../../../internal/bar-hospitality/BAR_HOSPITALITY_UNITS";
import { createCocktailShaker } from "../../../internal/bar-hospitality/createCocktailShaker";
import { createEspressoMachine } from "../../../internal/bar-hospitality/createEspressoMachine";

/** Declares a cocktail shaker and an espresso machine. */
export namespace AutoMovieArchetypeBarHospitality {
  /**
   * Declare a shaker or a machine standing on the counter at Y zero, the
   * machine's front toward `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBarHospitality.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBarHospitality.Affordance,
    AutoMovieArchetypeBarHospitality.Dimension
  > {
    return params.kind === "cocktailShaker"
      ? createCocktailShaker(params, seed)
      : createEspressoMachine(params, seed);
  }

  /**
   * The two kinds:
   *
   * - `cocktailShaker`: a three-piece shaker.
   * - `espressoMachine`: a counter espresso machine with its tamper.
   */
  export type Kind = "cocktailShaker" | "espressoMachine";

  /**
   * Places and joints:
   *
   * - `tinGrip`, `strainerTop`, `pourMouth`, `cap`: the shaker's grip, strainer,
   *   mouth and removable cap.
   * - `portafilter`, `portafilterGrip`, `groupHead`: the basket locking about
   *   the vertical into the group.
   * - `steamWand`: the wand swinging forward.
   * - `cupTray`, `brewButton`, `tamper`: the cup rest, the button and the tamper.
   */
  export type Affordance =
    | "tinGrip"
    | "strainerTop"
    | "pourMouth"
    | "cap"
    | "portafilter"
    | "portafilterGrip"
    | "groupHead"
    | "steamWand"
    | "cupTray"
    | "brewButton"
    | "tamper";

  /** The shaker's measurements, metres except `mass` in kilograms. */
  export type ShakerDimension =
    | "baseDiameter"
    | "tinDiameter"
    | "tinHeight"
    | "wallThickness"
    | "neckDiameter"
    | "shoulderHeight"
    | "neckHeight"
    | "capHeight"
    | "mass";

  /** The machine's measurements. */
  export type EspressoDimension =
    | "width"
    | "depth"
    | "height"
    | "plinthHeight"
    | "columnDepth"
    | "headHeight"
    | "groupDiameter"
    | "groupDrop"
    | "basketHeight"
    | "handleLength"
    | "handleDiameter"
    | "trayDepth"
    | "trayHeight"
    | "wandDiameter"
    | "wandLength"
    | "buttonDiameter"
    | "buttonTravel"
    | "tamperDiameter"
    | "tamperHeight"
    | "mass";

  /**
   * Every measurement of either kind:
   *
   * - `baseDiameter`, `tinDiameter`, `tinHeight`, `wallThickness`: the tin.
   * - `neckDiameter`, `shoulderHeight`, `neckHeight`, `capHeight`: the strainer,
   *   neck and cap.
   * - `width`, `depth`, `height`, `plinthHeight`, `columnDepth`, `headHeight`:
   *   the machine's body.
   * - `groupDiameter`, `groupDrop`, `basketHeight`, `handleLength`,
   *   `handleDiameter`: the group and portafilter.
   * - `trayDepth`, `trayHeight`: the cup tray.
   * - `wandDiameter`, `wandLength`: the steam wand.
   * - `buttonDiameter`, `buttonTravel`: the brew button.
   * - `tamperDiameter`, `tamperHeight`: the tamper.
   * - `mass`: the whole object.
   */
  export type Dimension = ShakerDimension | EspressoDimension;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BAR_HOSPITALITY_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { cocktailShaker: {}, espressoMachine: {} };

  /** One authored layout of each kind. */
  export interface IReference {
    /** One authored shaker. */
    readonly cocktailShaker: Readonly<Record<ShakerDimension, number>>;

    /** One authored machine. */
    readonly espressoMachine: Readonly<Record<EspressoDimension, number>>;
  }

  /**
   * One authored layout for each, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = BAR_HOSPITALITY_REFERENCE;

  /** Source position and optional scene ID of either kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `barHospitality`. */
    id?: string;
  }

  /** The shaker's parameters. */
  export interface IShakerParams
    extends IShared,
      Record<ShakerDimension, number> {
    /** Selects the shaker. */
    kind: "cocktailShaker";
  }

  /** The machine's parameters. */
  export interface IEspressoParams
    extends IShared,
      Record<EspressoDimension, number> {
    /** Selects the machine. */
    kind: "espressoMachine";
  }

  /** Either kind's parameters. */
  export type IParams = IShakerParams | IEspressoParams;
}
