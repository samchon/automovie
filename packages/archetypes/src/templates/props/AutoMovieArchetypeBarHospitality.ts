import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareBarHospitalityPart } from "../../internal/templates/barhospitality/declareBarHospitalityPart";

/** Declares a cocktail shaker, its cap, an espresso machine and a tamper. */
export namespace AutoMovieArchetypeBarHospitality {
  /** Kinds of hospitality-bar equipment. */
  export type Kind = "cocktailShaker" | "shakerCap" | "espressoMachine" | "tamper";
  /** Public places and controls. */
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
  /** Shaker dimensions. */
  export type ShakerDimension =
    | "baseDiameter"
    | "tinDiameter"
    | "tinHeight"
    | "wallThickness"
    | "neckDiameter"
    | "shoulderHeight"
    | "neckHeight"
    | "mass";
  /** Cap dimensions. */
  export type ShakerCapDimension = "wallThickness" | "neckDiameter" | "neckHeight" | "capHeight" | "mass";
  /** Espresso machine dimensions. */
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
  /** Tamper dimensions. */
  export type TamperDimension = "tamperDiameter" | "tamperHeight" | "mass";
  /** Any dimension. */
  export type Dimension = ShakerDimension | ShakerCapDimension | EspressoDimension | TamperDimension;
  /** Shaker build proportions. */
  export interface IShakerBuild {
    readonly shoulderTurn: number;
    readonly holeRows: readonly number[];
    readonly hole: number;
  }
  /** Cap build proportions. */
  export interface IShakerCapBuild {
    readonly straight: number;
    readonly crown: number;
  }
  /** Tamper build proportions. */
  export interface ITamperBuild {
    readonly tamperFace: number;
    readonly tamperKnob: readonly (readonly [height: number, radius: number])[];
  }
  /** Espresso build proportions. */
  export interface IEspressoBuild extends ITamperBuild {
    readonly portafilterTurn: number;
    readonly wandSwing: number;
    readonly cupRoom: number;
    readonly gripRoom?: number;
    readonly gripStart: number;
    readonly cupOuter: number;
    readonly cupInner: number;
    readonly cupHeight: number;
    readonly basketFoot: Readonly<{ wide: number; high: number }>;
    readonly portafilterNeck: Readonly<{ thick: number; from: number }>;
    readonly spoutPlace: number;
    readonly spoutLength: number;
    readonly spoutRadius: number;
    readonly trayWidth: number;
    readonly gridHeight: number;
    readonly slots: readonly number[];
    readonly slotWidth: number;
    readonly slotLength: number;
    readonly wandPlace: number;
    readonly wandBend: number;
    readonly wandBall: number;
    readonly buttonStand: number;
  }
  /** Tamper colours. */
  export type TamperColored = "tamperFace" | "tamperKnob";
  /** Espresso colours. */
  export type EspressoColored = TamperColored | "body" | "dark" | "bright" | "filter" | "button";
  /** Pouring stream options. */
  export interface IStream {
    readonly flow: IAutoMovieModelDeclaration.IExpression<string>;
    readonly speed: IAutoMovieModelDeclaration.IExpression<string>;
    readonly falls: IAutoMovieModelDeclaration.IExpression<string>;
    readonly color: string;
  }
  const TAMPER_BUILD: ITamperBuild = {
    tamperFace: 0.25,
    tamperKnob: [
      [0, 0.4],
      [0.35, 0.35],
      [0.75, 0.6],
      [0.92, 0.55],
      [1, 0.3],
    ],
  };
  const SHAKER_COLOR: string = "#c9ccd0";
  /** Default builds. */
  export const BUILD: Readonly<{
    cocktailShaker: IShakerBuild;
    shakerCap: IShakerCapBuild;
    espressoMachine: IEspressoBuild;
    tamper: ITamperBuild;
  }> = {
    cocktailShaker: { shoulderTurn: 0.25, holeRows: [-0.5, 0, 0.5], hole: 0.13 },
    shakerCap: { straight: 0.8, crown: 0.75 },
    espressoMachine: {
      ...TAMPER_BUILD,
      portafilterTurn: 45,
      wandSwing: 60,
      cupRoom: 0.07,
      gripStart: 1.3,
      cupOuter: 0.9,
      cupInner: 0.78,
      cupHeight: 0.65,
      basketFoot: { wide: 0.8, high: 0.12 },
      portafilterNeck: { thick: 0.4, from: 0.85 },
      spoutPlace: 0.4,
      spoutLength: 0.25,
      spoutRadius: 0.1,
      trayWidth: 0.8,
      gridHeight: 0.3,
      slots: [-0.42, -0.3, -0.18, -0.06, 0.06, 0.18, 0.3, 0.42],
      slotWidth: 0.06,
      slotLength: 0.8,
      wandPlace: 0.35,
      wandBend: 0.25,
      wandBall: 1.5,
      buttonStand: 2,
    },
    tamper: TAMPER_BUILD,
  };
  /** Default colours. */
  export const COLORS: Readonly<{
    tamper: Readonly<Record<TamperColored, string>>;
    espressoMachine: Readonly<Record<EspressoColored, string>>;
  }> = {
    tamper: { tamperFace: "#d8d8da", tamperKnob: "#24272c" },
    espressoMachine: {
      tamperFace: "#d8d8da",
      tamperKnob: "#24272c",
      body: "#b9bec4",
      dark: "#24272c",
      bright: "#d8d8da",
      filter: "#8a8d91",
      button: "#e05a3a",
    },
  };
  /** Reference dimensions. */
  export const REFERENCE: Readonly<{
    cocktailShaker: Readonly<Record<ShakerDimension, number>>;
    shakerCap: Readonly<Record<ShakerCapDimension, number>>;
    espressoMachine: Readonly<Record<EspressoDimension, number>>;
    tamper: Readonly<Record<TamperDimension, number>>;
  }> = {
    cocktailShaker: {
      baseDiameter: 0.065,
      tinDiameter: 0.09,
      tinHeight: 0.14,
      wallThickness: 0.001,
      neckDiameter: 0.042,
      shoulderHeight: 0.045,
      neckHeight: 0.02,
      mass: 0.26,
    },
    shakerCap: { wallThickness: 0.001, neckDiameter: 0.042, neckHeight: 0.02, capHeight: 0.035, mass: 0.04 },
    espressoMachine: {
      width: 0.34,
      depth: 0.4,
      height: 0.42,
      plinthHeight: 0.06,
      columnDepth: 0.16,
      headHeight: 0.11,
      groupDiameter: 0.075,
      groupDrop: 0.03,
      basketHeight: 0.035,
      handleLength: 0.16,
      handleDiameter: 0.028,
      trayDepth: 0.18,
      trayHeight: 0.02,
      wandDiameter: 0.012,
      wandLength: 0.14,
      buttonDiameter: 0.025,
      buttonTravel: 0.004,
      tamperDiameter: 0.058,
      tamperHeight: 0.08,
      mass: 12,
    },
    tamper: { tamperDiameter: 0.058, tamperHeight: 0.08, mass: 0.5 },
  };
  /** Choices. */
  export const CHOICES = {
    kind: ["cocktailShaker", "shakerCap", "espressoMachine", "tamper"] as const,
  } as const;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Partial sizes and mass. */
  export type IPartSizes<Name extends string> = Readonly<
    Partial<Record<Exclude<Name, "mass">, PartMeasure>>
  > & { readonly kg?: number };
  /** Cocktail shaker params. */
  export type IShakerPartParams = IPartSizes<ShakerDimension> & {
    readonly kind?: "cocktailShaker";
    readonly build?: Readonly<Partial<IShakerBuild>>;
    readonly color?: string;
    readonly stream?: IStream;
  };
  /** Shaker cap params. */
  export type IShakerCapPartParams = IPartSizes<ShakerCapDimension> & {
    readonly kind: "shakerCap";
    readonly build?: Readonly<Partial<IShakerCapBuild>>;
    readonly color?: string;
  };
  /** Espresso machine params. */
  export type IEspressoPartParams = IPartSizes<EspressoDimension> & {
    readonly kind: "espressoMachine";
    readonly build?: Readonly<Partial<IEspressoBuild>>;
    readonly colors?: Readonly<Partial<Record<EspressoColored, string>>>;
    readonly stream?: IStream;
    readonly tamper?: false;
  };
  /** Tamper params. */
  export type ITamperPartParams = IPartSizes<TamperDimension> & {
    readonly kind: "tamper";
    readonly build?: Readonly<Partial<ITamperBuild>>;
    readonly colors?: Readonly<Partial<Record<TamperColored, string>>>;
  };
  /** Any kind's parameters. */
  export type IPartParams =
    | IShakerPartParams
    | IShakerCapPartParams
    | IEspressoPartParams
    | ITamperPartParams;
  /** Declare hospitality-bar equipment on the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBarHospitalityPart(params, REFERENCE, BUILD, COLORS, SHAKER_COLOR);
  }
}
