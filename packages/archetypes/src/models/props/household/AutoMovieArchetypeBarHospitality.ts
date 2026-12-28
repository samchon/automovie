import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BAR_HOSPITALITY_BUILD } from "../../../internal/bar-hospitality/BAR_HOSPITALITY_BUILD";
import { BAR_HOSPITALITY_COLORS } from "../../../internal/bar-hospitality/BAR_HOSPITALITY_COLORS";
import { BAR_HOSPITALITY_DRESSES } from "../../../internal/bar-hospitality/BAR_HOSPITALITY_DRESSES";
import { BAR_HOSPITALITY_REFERENCE } from "../../../internal/bar-hospitality/BAR_HOSPITALITY_REFERENCE";
import { BAR_HOSPITALITY_UNITS } from "../../../internal/bar-hospitality/BAR_HOSPITALITY_UNITS";
import { createCocktailShaker } from "../../../internal/bar-hospitality/createCocktailShaker";
import { createEspressoMachine } from "../../../internal/bar-hospitality/createEspressoMachine";
import { createShakerCap } from "../../../internal/bar-hospitality/createShakerCap";
import { createTamper } from "../../../internal/bar-hospitality/createTamper";
import { detailBarHospitality } from "../../../internal/bar-hospitality/detailBarHospitality";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCocktailShakerPart } from "../../../internal/household-parts/declareCocktailShakerPart";
import { declareEspressoMachinePart } from "../../../internal/household-parts/declareEspressoMachinePart";
import { declareShakerCapPart } from "../../../internal/household-parts/declareShakerCapPart";
import { declareTamperPart } from "../../../internal/household-parts/declareTamperPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePourVessel } from "../container/AutoMovieArchetypePourVessel";

/** Declares a cocktail shaker, its cap, an espresso machine and a tamper. */
export namespace AutoMovieArchetypeBarHospitality {
  /**
   * Declare a shaker, its cap, a machine or a tamper standing on the counter at Y
   * zero, the machine's front toward `+Z`.
   *
   * With a `stream` stated, the channel `pouring`, a share of its flow and 0 at rest, runs
   * the coffee out of both spouts, or the drink over the shaker's rim at `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeBarHospitality.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBarHospitality.Affordance,
    AutoMovieArchetypeBarHospitality.Dimension
  > {
    const model = createKind(params, seed);
    return dressModel(model, detail, BAR_HOSPITALITY_DRESSES[params.kind], () =>
      detailBarHospitality(model, params),
    );
  }

  /**
   * The four kinds:
   *
   * - `cocktailShaker`: a shaker with its strainer, open at the neck.
   * - `shakerCap`: the cap that closes the shaker.
   * - `espressoMachine`: a counter espresso machine, with a tamper on top where
   *   its sizes are given.
   * - `tamper`: a loose tamper, which presses the coffee in a basket.
   */
  export type Kind =
    | "cocktailShaker"
    | "shakerCap"
    | "espressoMachine"
    | "tamper";

  /**
   * Places and joints:
   *
   * - `tinGrip`, `strainerTop`, `mouth`: the shaker's grip, the perforated
   *   plate in its neck and its mouth.
   * - `capSeat`: the shoulder round the shaker's neck, where the cap goes on.
   * - `grip`, `seat`: the cap's hold and its open rim. The cap is on when its
   *   `seat` coincides with the shaker's `capSeat`.
   * - `portafilter`, `portafilterGrip`, `groupHead`: the basket's handle, which
   *   is locked into the group while it points to the front and turns its build's
   *   `portafilterTurn` toward `-X` until it is free.
   * - `steamWand`: the wand, hanging at rest, swinging up to the front.
   * - `cupTop`, `brewButton`: the cup rest and the button on the front.
   * - `tamper`, `tamperLift`: the tamper's hold and its way up off the machine. A
   *   loose tamper has the hold, and its `seat` is the face that presses.
   */
  export type Affordance =
    | "tinGrip"
    | "strainerTop"
    | "mouth"
    | "capSeat"
    | "grip"
    | "seat"
    | "portafilter"
    | "portafilterGrip"
    | "groupHead"
    | "steamWand"
    | "cupTop"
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

  /** A loose tamper's measurements, metres except `mass` in kilograms. */
  export type TamperDimension = "tamperDiameter" | "tamperHeight" | "mass";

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
    | EspressoDimension
    | TamperDimension;

  function createKind(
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
      case "tamper":
        return createTamper(params, seed);
    }
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BAR_HOSPITALITY_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { cocktailShaker: {}, shakerCap: {}, espressoMachine: {}, tamper: {} };

  /** One layout of each kind. */
  export interface IReference {
    /** One shaker. */
    readonly cocktailShaker: Readonly<Record<ShakerDimension, number>>;

    /** The cap of that shaker. */
    readonly shakerCap: Readonly<Record<ShakerCapDimension, number>>;

    /** One machine. */
    readonly espressoMachine: Readonly<Record<EspressoDimension, number>>;

    /** One tamper. */
    readonly tamper: Readonly<Record<TamperDimension, number>>;
  }

  /**
   * One layout for each, for display and for callers without a measured
   * specimen. Its sizes are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = BAR_HOSPITALITY_REFERENCE;

  /** What a shaker is made to, beside its measurements. */
  export interface IShakerBuild {
    /**
     * How far the strainer has narrowed half way up its shoulder, a share of the
     * way from the tin's radius to the neck's.
     */
    shoulderTurn: number;

    /** The rows and the columns of the plate's holes, shares of its radius. */
    holeRows: readonly number[];

    /** A hole's radius, a share of the plate's. */
    hole: number;
  }

  /** What a cap is made to, beside its measurements. */
  export interface IShakerCapBuild {
    /** The height of its straight wall, a share of the cap's. */
    straight: number;

    /** The radius of its top, a share of the wall's. */
    crown: number;
  }

  /** What a tamper is made to, beside its measurements. */
  export interface ITamperBuild {
    /** The height of its face, a share of the tamper's. */
    tamperFace: number;

    /**
     * Its knob from the face up: heights as shares of the knob's and radii as
     * shares of the face's.
     */
    tamperKnob: readonly (readonly [height: number, radius: number])[];
  }

  /** What a machine is made to, beside its measurements. */
  export interface IEspressoBuild extends ITamperBuild {
    /** Degrees from the locked portafilter to the free one. */
    portafilterTurn: number;

    /** Degrees the wand swings up to the front. */
    wandSwing: number;

    /** The least room under the portafilter for a cup, metres. */
    cupRoom: number;

    /**
     * The least hold on the portafilter's handle for the hand that takes it, metres;
     * not checked when absent.
     */
    gripRoom?: number;

    /** The handle's near end from the group's axis, a share of its radius. */
    gripStart: number;

    /** The basket's outer radius, a share of the group's. */
    cupOuter: number;

    /** The basket's hollow, a share of the group's radius. */
    cupInner: number;

    /** The basket without its spouts, a share of `basketHeight`. */
    cupHeight: number;

    /** The basket's foot, closed and drawn in. */
    basketFoot: IBasketFoot;

    /** The neck between the basket and the handle. */
    portafilterNeck: IPortafilterNeck;

    /** Each spout's distance from the middle, a share of the group's radius. */
    spoutPlace: number;

    /** Each spout's length, a share of `basketHeight`. */
    spoutLength: number;

    /** Each spout's radius, a share of `basketHeight`. */
    spoutRadius: number;

    /** The tray's width, a share of the machine's. */
    trayWidth: number;

    /** The grid's thickness, a share of the tray's height. */
    gridHeight: number;

    /** The grid's slots by their place across it, shares of its width. */
    slots: readonly number[];

    /** A slot's width, a share of the grid's. */
    slotWidth: number;

    /** A slot's length, a share of the grid's depth. */
    slotLength: number;

    /** The wand's distance from the middle, a share of the machine's width. */
    wandPlace: number;

    /** How far the wand's tip stands to the front, a share of its length. */
    wandBend: number;

    /** The radius of the ball the wand turns on, a share of the wand's. */
    wandBall: number;

    /** How far the brew button stands out, in its own travels. */
    buttonStand: number;
  }

  /** The closed foot of a basket. */
  export interface IBasketFoot {
    /** The radius it stands on, a share of the group's. */
    wide: number;

    /** Its height, a share of the basket's without its spouts. */
    high: number;
  }

  /** The neck between a basket and its handle. */
  export interface IPortafilterNeck {
    /** Its radius, a share of the handle's. */
    thick: number;

    /** Where it begins from the group's axis, a share of the group's radius. */
    from: number;
  }

  /** The build of every kind. */
  export interface IBuild {
    /** The shaker's. */
    readonly cocktailShaker: Readonly<IShakerBuild>;

    /** The cap's. */
    readonly shakerCap: Readonly<IShakerCapBuild>;

    /** The machine's. */
    readonly espressoMachine: Readonly<IEspressoBuild>;

    /** The tamper's. */
    readonly tamper: Readonly<ITamperBuild>;
  }

  /** The build that {@link create} takes where its author states none; the sizes are estimates. */
  export const BUILD: IBuild = BAR_HOSPITALITY_BUILD;

  /**
   * What of a tamper has a color of its own:
   *
   * - `tamperFace`: the tamper's face.
   * - `tamperKnob`: its knob.
   */
  export type TamperColored = "tamperFace" | "tamperKnob";

  /**
   * What of an espresso machine has a color of its own, beside the tamper on it:
   *
   * - `body`: the housing.
   * - `dark`: the tray and the handles.
   * - `bright`: the bright metal.
   * - `filter`: the portafilter and its spouts.
   * - `button`: the brew button.
   */
  export type EspressoColored =
    | TamperColored
    | "body"
    | "dark"
    | "bright"
    | "filter"
    | "button";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A tamper. */
    tamper: Readonly<Record<TamperColored, string>>;

    /** An espresso machine. */
    espressoMachine: Readonly<Record<EspressoColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = BAR_HOSPITALITY_COLORS;

  /** What runs out of a shaker, or of both spouts of a machine together. */
  export interface IStream extends AutoMovieArchetypePourVessel.IStream {
    /** Its color, as `#rrggbb`. */
    color: string;
  }

  /** Source position and optional scene ID of any kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `barHospitality`. */
    id?: string;
  }

  /** The shaker's parameters. */
  export interface IShakerParams
    extends IShared, Record<ShakerDimension, number> {
    /** Selects the shaker. */
    kind: "cocktailShaker";

    /** What differs from {@link BUILD}. */
    build?: Partial<IShakerBuild>;

    /** Color of the shaker, as `#rrggbb`; an authored one when absent. */
    color?: string;

    /** The drink that runs out over the rim. Absent, nothing pours. */
    stream?: IStream;
  }

  /** The cap's parameters. */
  export interface IShakerCapParams
    extends IShared, Record<ShakerCapDimension, number> {
    /** Selects the cap. */
    kind: "shakerCap";

    /** What differs from {@link BUILD}. */
    build?: Partial<IShakerCapBuild>;

    /** Color of the cap, as `#rrggbb`; an authored one when absent. */
    color?: string;
  }

  /** The machine's parameters. */
  export interface IEspressoParams
    extends IShared,
      Record<
        Exclude<EspressoDimension, "tamperDiameter" | "tamperHeight">,
        number
      > {
    /** Selects the machine. */
    kind: "espressoMachine";

    /** Its tamper's diameter, metres; no tamper when both sizes are absent. */
    tamperDiameter?: number;

    /** Its tamper's height, metres; no tamper when both sizes are absent. */
    tamperHeight?: number;

    /** What differs from {@link BUILD}. */
    build?: Partial<IEspressoBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<EspressoColored, string>>>;

    /** The coffee that runs into the cup. Absent, nothing pours. */
    stream?: IStream;
  }

  /** The loose tamper's parameters. */
  export interface ITamperParams
    extends IShared, Record<TamperDimension, number> {
    /** Selects the tamper. */
    kind: "tamper";

    /** What differs from {@link BUILD}. */
    build?: Partial<ITamperBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<TamperColored, string>>>;
  }

  /** Any kind's parameters. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (
    | IShakerParams
    | IShakerCapParams
    | IEspressoParams
    | ITamperParams
  );

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      cocktailShaker: true,
      shakerCap: true,
      espressoMachine: true,
      tamper: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes that differ from {@link REFERENCE}, metres, and the mass. */
  export type IPartSizes<Name extends string> = Readonly<
    Partial<Record<Exclude<Name, "mass">, PartMeasure>>
  > & {
    /** Mass of the whole object, kilograms. Absent, that of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  };

  /** A shaker as a part. */
  export type IShakerPartParams = IPartSizes<ShakerDimension> &
    Readonly<Pick<IShakerParams, "build" | "color" | "stream">> & {
      /** Selects the shaker, also when absent. */
      readonly kind?: "cocktailShaker";
    };

  /** The cap of a shaker as a part. */
  export type IShakerCapPartParams = IPartSizes<ShakerCapDimension> &
    Readonly<Pick<IShakerCapParams, "build" | "color">> & {
      /** Selects the cap. */
      readonly kind: "shakerCap";
    };

  /** An espresso machine as a part. */
  export type IEspressoPartParams = IPartSizes<EspressoDimension> &
    Readonly<Pick<IEspressoParams, "build" | "colors" | "stream">> & {
      /** Selects the machine. */
      readonly kind: "espressoMachine";

      /** `false` leaves out the tamper on the machine. */
      readonly tamper?: false;
    };

  /** A loose tamper as a part. */
  export type ITamperPartParams = IPartSizes<TamperDimension> &
    Readonly<Pick<ITamperParams, "build" | "colors">> & {
      /** Selects the tamper. */
      readonly kind: "tamper";
    };

  /** What any kind is made of as a part. */
  export type IPartParams =
    | IShakerPartParams
    | IShakerCapPartParams
    | IEspressoPartParams
    | ITamperPartParams;

  /**
   * Declare a shaker, its cap, an espresso machine or a tamper on the origin.
   *
   * Their places and controls are those of {@link Affordance}. The `seat` of a cap or a tamper
   * looks down, so a cap is on when its `seat` meets the shaker's `capSeat`. The portafilter's
   * handle turns by `portafilter`, `steamWand` lifts the wand to the front, `brewButton` goes in
   * and `tamperLift` takes the tamper off the machine. With a `stream`, the channel `pouring`
   * from 0 to 1 lets the coffee fall from both spouts, or the drink over the shaker's rim at
   * `+Z`.
   *
   * @param params The kind and what differs from {@link REFERENCE} and {@link BUILD}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    switch (params.kind) {
      case undefined:
      case "cocktailShaker":
        return declareCocktailShakerPart(params, REFERENCE.cocktailShaker, BUILD.cocktailShaker);
      case "shakerCap":
        return declareShakerCapPart(params, REFERENCE.shakerCap, BUILD.shakerCap);
      case "espressoMachine":
        return declareEspressoMachinePart(params, REFERENCE.espressoMachine, BUILD.espressoMachine);
      case "tamper":
        return declareTamperPart(params, REFERENCE.tamper, BUILD.tamper);
    }
  }
}
