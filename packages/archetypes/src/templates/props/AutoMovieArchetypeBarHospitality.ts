import { BAR_HOSPITALITY_REFERENCE } from "../../internal/templates/barhospitality/BAR_HOSPITALITY_REFERENCE";
import { BAR_HOSPITALITY_BUILD } from "../../internal/templates/barhospitality/BAR_HOSPITALITY_BUILD";
import { BAR_HOSPITALITY_COLORS } from "../../internal/templates/barhospitality/BAR_HOSPITALITY_COLORS";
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

  /** Default builds. */
  export const BUILD: Readonly<{
    cocktailShaker: IShakerBuild;
    shakerCap: IShakerCapBuild;
    espressoMachine: IEspressoBuild;
    tamper: ITamperBuild;
  }> = BAR_HOSPITALITY_BUILD;
  /** Default colours. */
  export const COLORS: Readonly<{
    tamper: Readonly<Record<TamperColored, string>>;
    espressoMachine: Readonly<Record<EspressoColored, string>>;
  }> = BAR_HOSPITALITY_COLORS;
  /** Reference dimensions. */
  export const REFERENCE: Readonly<{
    cocktailShaker: Readonly<Record<ShakerDimension, number>>;
    shakerCap: Readonly<Record<ShakerCapDimension, number>>;
    espressoMachine: Readonly<Record<EspressoDimension, number>>;
    tamper: Readonly<Record<TamperDimension, number>>;
  }> = BAR_HOSPITALITY_REFERENCE;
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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBarHospitalityPart(params);
  }
}
