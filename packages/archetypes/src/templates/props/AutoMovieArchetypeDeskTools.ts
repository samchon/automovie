import { DESK_TOOLS_REFERENCE } from "../../internal/templates/desktools/DESK_TOOLS_REFERENCE";
import { DESK_TOOLS_BUILDS } from "../../internal/templates/desktools/DESK_TOOLS_BUILDS";
import { DESK_TOOLS_COLORS } from "../../internal/templates/desktools/DESK_TOOLS_COLORS";
import { DESK_TOOLS_COLOR } from "../../internal/templates/desktools/DESK_TOOLS_COLOR";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareDeskToolsPart } from "../../internal/templates/desktools/declareDeskToolsPart";

/** Declares a stapler, a rubber stamp, an ink pad and a file folder. */
export namespace AutoMovieArchetypeDeskTools {
  /** Kinds of desk tool. */
  export type Kind = "stapler" | "rubberStamp" | "inkPad" | "fileFolder";
  /** Public places and controls. */
  export type Affordance =
    | "pressTop"
    | "push"
    | "capLift"
    | "magazine"
    | "mouth"
    | "rest"
    | "grip"
    | "stampFace"
    | "lid"
    | "lidEdge"
    | "padFace"
    | "frontCover"
    | "coverEdge"
    | "spine"
    | "tabGrip";
  /** Stapler dimensions. */
  export type StaplerDimension = "length" | "width" | "baseHeight" | "armHeight" | "throatHeight" | "mass";
  /** Rubber stamp dimensions. */
  export type StampDimension = "faceWidth" | "faceDepth" | "baseHeight" | "handleHeight" | "handleDiameter" | "mass";
  /** Ink pad dimensions. */
  export type InkPadDimension = "width" | "depth" | "trayHeight" | "padThickness" | "lidHeight" | "inset" | "mass";
  /** File folder dimensions. */
  export type FolderDimension = "width" | "depth" | "coverThickness" | "spineHeight" | "tabWidth" | "tabLength" | "mass";
  /** Any dimension. */
  export type Dimension = StaplerDimension | StampDimension | InkPadDimension | FolderDimension;
  /** Staple strip proportions. */
  export interface IStrip { readonly width: number; readonly height: number }
  /** Stapler magazine proportions. */
  export interface IMagazine { readonly length: number; readonly width: number; readonly height: number; readonly wall: number }
  /** Stapler build proportions. */
  export interface IStaplerBuild {
    readonly post: number;
    readonly pedestal: number;
    readonly anvil: number;
    readonly anvilDepth: number;
    readonly magazine: IMagazine;
    readonly staples: number;
    readonly strip: IStrip;
    readonly opening: number;
  }
  /** Turned handle station. */
  export interface ITurning { readonly at: number; readonly radius: number }
  /** Rubber stamp build proportions. */
  export interface IStampBuild { readonly die: number; readonly handle: readonly ITurning[] }
  /** Ink pad build proportions. */
  export interface IInkPadBuild { readonly floor: number; readonly lip: number; readonly wall: number; readonly opening: number }
  /** Default builds. */
  export const BUILDS: Readonly<{ stapler: IStaplerBuild; rubberStamp: IStampBuild; inkPad: IInkPadBuild }> = DESK_TOOLS_BUILDS;
  /** Stapler coloured parts. */
  export type StaplerColored = "body" | "steel" | "cap";
  /** Stamp coloured parts. */
  export type StampColored = "die" | "mount" | "handle";
  /** Ink pad coloured parts. */
  export type InkPadColored = "case" | "pad";
  /** Default colours. */
  export const COLORS: Readonly<{
    stapler: Readonly<Record<StaplerColored, string>>;
    rubberStamp: Readonly<Record<StampColored, string>>;
    inkPad: Readonly<Record<InkPadColored, string>>;
  }> = DESK_TOOLS_COLORS;
  /** Default folder colour. */
  export const COLOR: string = DESK_TOOLS_COLOR;
  /** Reference dimensions. */
  export const REFERENCE: Readonly<{
    stapler: Readonly<Record<StaplerDimension, number>>;
    rubberStamp: Readonly<Record<StampDimension, number>>;
    inkPad: Readonly<Record<InkPadDimension, number>>;
    fileFolder: Readonly<Record<FolderDimension, number>>;
  }> = DESK_TOOLS_REFERENCE;
  /** Choices. */
  export const CHOICES = { kind: ["stapler", "rubberStamp", "inkPad", "fileFolder"] as const } as const;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Stapler params. */
  export interface IStaplerPartParams
    extends Readonly<Partial<Record<Exclude<StaplerDimension, "mass">, PartMeasure>>> {
    readonly kind?: "stapler";
    readonly build?: Readonly<Partial<IStaplerBuild>>;
    readonly colors?: Readonly<Partial<Record<StaplerColored, string>>>;
    readonly kg?: number;
  }
  /** Rubber stamp params. */
  export interface IStampPartParams
    extends Readonly<Partial<Record<Exclude<StampDimension, "mass">, PartMeasure>>> {
    readonly kind: "rubberStamp";
    readonly build?: Readonly<Partial<IStampBuild>>;
    readonly colors?: Readonly<Partial<Record<StampColored, string>>>;
    readonly kg?: number;
  }
  /** Ink pad params. */
  export interface IInkPadPartParams
    extends Readonly<Partial<Record<Exclude<InkPadDimension, "mass">, PartMeasure>>> {
    readonly kind: "inkPad";
    readonly build?: Readonly<Partial<IInkPadBuild>>;
    readonly colors?: Readonly<Partial<Record<InkPadColored, string>>>;
    readonly kg?: number;
  }
  /** File folder params. */
  export interface IFolderPartParams
    extends Readonly<Partial<Record<Exclude<FolderDimension, "mass">, PartMeasure>>> {
    readonly kind: "fileFolder";
    readonly color?: string;
    readonly kg?: number;
  }
  /** Any desk tool params. */
  export type IPartParams = IStaplerPartParams | IStampPartParams | IInkPadPartParams | IFolderPartParams;
  /** Declare a desk tool resting on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDeskToolsPart(params);
  }
}
