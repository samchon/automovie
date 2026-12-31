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
  export const BUILDS: Readonly<{ stapler: IStaplerBuild; rubberStamp: IStampBuild; inkPad: IInkPadBuild }> = {
    stapler: {
      post: 0.08,
      pedestal: 0.8,
      anvil: 0.08,
      anvilDepth: 0.1,
      magazine: { length: 0.98, width: 0.42, height: 0.4, wall: 0.05 },
      staples: 0.5,
      strip: { width: 0.9, height: 0.8 },
      opening: 100,
    },
    rubberStamp: {
      die: 0.15,
      handle: [
        { at: 0, radius: 0.8 },
        { at: 0.1, radius: 0.75 },
        { at: 0.35, radius: 0.5 },
        { at: 0.6, radius: 0.85 },
        { at: 0.78, radius: 1 },
        { at: 0.93, radius: 0.8 },
        { at: 1, radius: 0.4 },
      ],
    },
    inkPad: { floor: 0.2, lip: 0.7, wall: 0.5, opening: 120 },
  };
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
  }> = {
    stapler: { body: "#24272c", steel: "#b9bdc3", cap: "#2b5c8a" },
    rubberStamp: { die: "#a34a3c", mount: "#8a5a33", handle: "#24272c" },
    inkPad: { case: "#2f3742", pad: "#3a3f8f" },
  };
  /** Default folder colour. */
  export const COLOR: string = "#d9b26f";
  /** Reference dimensions. */
  export const REFERENCE: Readonly<{
    stapler: Readonly<Record<StaplerDimension, number>>;
    rubberStamp: Readonly<Record<StampDimension, number>>;
    inkPad: Readonly<Record<InkPadDimension, number>>;
    fileFolder: Readonly<Record<FolderDimension, number>>;
  }> = {
    stapler: { length: 0.17, width: 0.045, baseHeight: 0.018, armHeight: 0.022, throatHeight: 0.012, mass: 0.25 },
    rubberStamp: { faceWidth: 0.05, faceDepth: 0.025, baseHeight: 0.02, handleHeight: 0.05, handleDiameter: 0.022, mass: 0.08 },
    inkPad: { width: 0.11, depth: 0.075, trayHeight: 0.012, padThickness: 0.004, lidHeight: 0.008, inset: 0.008, mass: 0.1 },
    fileFolder: { width: 0.23, depth: 0.31, coverThickness: 0.001, spineHeight: 0.02, tabWidth: 0.015, tabLength: 0.08, mass: 0.09 },
  };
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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDeskToolsPart(params, REFERENCE, BUILDS, COLORS, COLOR);
  }
}
