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
import { createShakerCap } from "../../../internal/bar-hospitality/createShakerCap";

/** Declares a cocktail shaker, its cap and an espresso machine. */
export namespace AutoMovieArchetypeBarHospitality {
  /**
   * Declare a shaker, its cap or a machine standing on the counter at Y zero, the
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
    switch (params.kind) {
      case "cocktailShaker":
        return createCocktailShaker(params, seed);
      case "shakerCap":
        return createShakerCap(params, seed);
      case "espressoMachine":
        return createEspressoMachine(params, seed);
    }
  }

  /**
   * The three kinds:
   *
   * - `cocktailShaker`: a shaker with its strainer, open at the neck.
   * - `shakerCap`: the cap that closes the shaker.
   * - `espressoMachine`: a counter espresso machine with its tamper.
   */
  export type Kind = "cocktailShaker" | "shakerCap" | "espressoMachine";

  /**
   * Places and joints:
   *
   * - `tinGrip`, `strainerTop`, `pourMouth`: the shaker's grip, the perforated
   *   plate in its neck and its mouth.
   * - `capSeat`: the shoulder round the shaker's neck, where the cap goes on.
   * - `grip`, `seat`: the cap's hold and its open rim. The cap is on when its
   *   `seat` coincides with the shaker's `capSeat`.
   * - `portafilter`, `portafilterGrip`, `groupHead`: the basket's handle, which
   *   is locked into the group while it points to the front and turns 45 degrees
   *   toward `-X` until it is free.
   * - `steamWand`: the wand, hanging at rest, swinging up to the front.
   * - `cupTray`, `brewButton`: the cup rest and the button on the front.
   * - `tamper`, `tamperLift`: the tamper's hold and its way up off the machine.
   */
  export type Affordance =
    | "tinGrip"
    | "strainerTop"
    | "pourMouth"
    | "capSeat"
    | "grip"
    | "seat"
    | "portafilter"
    | "portafilterGrip"
    | "groupHead"
    | "steamWand"
    | "cupTray"
    | "brewButton"
    | "tamper"
    | "tamperLift";

  /** The shaker's measurements, metres except `mass` in kilograms. */
  export type ShakerDimension =
    | "baseDiameter"
    | "tinDiameter"
    | "tinHeight"
    | "wallThickness"
    | "neckDiameter"
    | "shoulderHeight"
    | "neckHeight"
    | "mass";

  /**
   * The cap's measurements, metres except `mass` in kilograms. `neckDiameter` and
   * `neckHeight` are those of the shaker it fits.
   */
  export type ShakerCapDimension =
    | "wallThickness"
    | "neckDiameter"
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
   * Every measurement of any kind:
   *
   * - `baseDiameter`, `tinDiameter`, `tinHeight`, `wallThickness`: the tin.
   * - `neckDiameter`, `shoulderHeight`, `neckHeight`, `capHeight`: the strainer,
   *   neck and cap.
   * - `width`, `depth`, `height`, `plinthHeight`, `columnDepth`, `headHeight`:
   *   the machine's body.
   * - `groupDiameter`, `groupDrop`, `basketHeight`, `handleLength`,
   *   `handleDiameter`: the group and the portafilter: its basket with the
   *   spouts, and its handle from the group's axis to its end.
   * - `trayDepth`, `trayHeight`: the cup tray.
   * - `wandDiameter`, `wandLength`: the steam wand.
   * - `buttonDiameter`, `buttonTravel`: the brew button.
   * - `tamperDiameter`, `tamperHeight`: the tamper.
   * - `mass`: the whole object.
   */
  export type Dimension =
    | ShakerDimension
    | ShakerCapDimension
    | EspressoDimension;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BAR_HOSPITALITY_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { cocktailShaker: {}, shakerCap: {}, espressoMachine: {} };

  /** One authored layout of each kind. */
  export interface IReference {
    /** One authored shaker. */
    readonly cocktailShaker: Readonly<Record<ShakerDimension, number>>;

    /** The cap of that shaker. */
    readonly shakerCap: Readonly<Record<ShakerCapDimension, number>>;

    /** One authored machine. */
    readonly espressoMachine: Readonly<Record<EspressoDimension, number>>;
  }

  /**
   * One authored layout for each, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = BAR_HOSPITALITY_REFERENCE;

  /** Source position and optional scene ID of any kind. */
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

  /** The cap's parameters. */
  export interface IShakerCapParams
    extends IShared,
      Record<ShakerCapDimension, number> {
    /** Selects the cap. */
    kind: "shakerCap";
  }

  /** The machine's parameters. */
  export interface IEspressoParams
    extends IShared,
      Record<EspressoDimension, number> {
    /** Selects the machine. */
    kind: "espressoMachine";
  }

  /** Any kind's parameters. */
  export type IParams = IShakerParams | IShakerCapParams | IEspressoParams;
}
