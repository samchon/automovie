import { MAKEUP_ITEM_REFERENCE } from "../../internal/templates/makeupitem/MAKEUP_ITEM_REFERENCE";
import { MAKEUP_ITEM_BUILDS } from "../../internal/templates/makeupitem/MAKEUP_ITEM_BUILDS";
import { MAKEUP_ITEM_COLORS } from "../../internal/templates/makeupitem/MAKEUP_ITEM_COLORS";
import type {
  IAutoMovieColor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareMakeupItemPart } from "../../internal/templates/makeupitem/declareMakeupItemPart";

/** Declares a makeup brush, a mascara tube and its wand. */
export namespace AutoMovieArchetypeMakeupItem {
  /** Kinds of makeup item. */
  export type Kind = "makeupBrush" | "mascaraTube" | "mascaraWand";
  /** Public places and controls. */
  export type Affordance = "grip" | "tip" | "tubeBody" | "wandSeat" | "seat" | "capGrip" | "wandTip";
  /** Brush dimensions. */
  export type BrushDimension =
    | "handleLength"
    | "handleDiameter"
    | "ferruleLength"
    | "ferruleDiameter"
    | "bristleLength"
    | "bristleDiameter"
    | "mass";
  /** Brush open dimensions. */
  export type BrushOpenDimension = "buttDiameter" | "bristleBelly" | "bristleTip";
  /** Tube dimensions. */
  export type MascaraTubeDimension = "tubeLength" | "tubeDiameter" | "wallThickness" | "capLength" | "capDiameter" | "mass";
  /** Tube open dimensions. */
  export type MascaraTubeOpenDimension = "neckLength";
  /** Wand dimensions. */
  export type MascaraWandDimension =
    | "tubeLength"
    | "wallThickness"
    | "capLength"
    | "capDiameter"
    | "stemLength"
    | "stemDiameter"
    | "brushLength"
    | "brushDiameter"
    | "mass";
  /** Wand open dimensions. */
  export type MascaraWandOpenDimension = "skirtDepth";
  /** Any dimension. */
  export type Dimension =
    | BrushDimension
    | BrushOpenDimension
    | MascaraTubeDimension
    | MascaraTubeOpenDimension
    | MascaraWandDimension
    | MascaraWandOpenDimension;
  /** Default colours. */
  export const COLORS = MAKEUP_ITEM_COLORS;
  /** Coloured parts. */
  export type Colored = keyof typeof COLORS;
  /** Brush build proportions. */
  export interface IBrushBuild { readonly belly: number }
  /** Closed end of a cap. */
  export interface ICapEnd { readonly radius: number; readonly length: number }
  /** Wand build proportions. */
  export interface IWandBuild {
    readonly belly: number;
    readonly tip: number;
    readonly end: ICapEnd;
    readonly root: number;
  }
  /** Default builds. */
  export const BUILDS: Readonly<{ makeupBrush: IBrushBuild; mascaraWand: IWandBuild }> = MAKEUP_ITEM_BUILDS;
  /** Reference dimensions. */
  export interface IReference {
    readonly makeupBrush: Readonly<Record<BrushDimension, number>>;
    readonly mascaraTube: Readonly<Record<MascaraTubeDimension, number>>;
    readonly mascaraWand: Readonly<Record<MascaraWandDimension, number>>;
  }
  /** Reference specimens. */
  export const REFERENCE: IReference = MAKEUP_ITEM_REFERENCE;
  /** Mascara fill inside a tube. */
  export interface IMascara { readonly level: number; readonly density?: number }
  /** Choices. */
  export const CHOICES = { kind: ["makeupBrush", "mascaraTube", "mascaraWand"] as const } as const;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Shared mass parameter. */
  export interface ISharedPartParams { readonly kg?: number }
  /** Makeup brush params. */
  export interface IBrushPartParams
    extends ISharedPartParams, Readonly<Partial<Record<Exclude<BrushDimension, "mass"> | BrushOpenDimension, PartMeasure>>> {
    readonly kind?: "makeupBrush";
    readonly build?: Readonly<Partial<IBrushBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly give?: number;
    readonly powder?: Pick<IAutoMovieColor, "r" | "g" | "b">;
  }
  /** Mascara tube params. */
  export interface IMascaraTubePartParams
    extends ISharedPartParams, Readonly<Partial<Record<Exclude<MascaraTubeDimension, "mass"> | MascaraTubeOpenDimension, PartMeasure>>> {
    readonly kind: "mascaraTube";
    readonly mascara?: Readonly<IMascara>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** Mascara wand params. */
  export interface IMascaraWandPartParams
    extends ISharedPartParams, Readonly<Partial<Record<Exclude<MascaraWandDimension, "mass" | "tubeLength"> | MascaraWandOpenDimension, PartMeasure>>> {
    readonly kind: "mascaraWand";
    readonly build?: Readonly<Partial<IWandBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly give?: number;
    readonly mascara?: Pick<IAutoMovieColor, "r" | "g" | "b">;
  }
  /** Any makeup item params. */
  export type IPartParams = IBrushPartParams | IMascaraTubePartParams | IMascaraWandPartParams;
  /** Declare a grooming item on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareMakeupItemPart(params);
  }
}
