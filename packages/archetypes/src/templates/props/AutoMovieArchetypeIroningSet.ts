import { IRONING_SET_REFERENCE } from "../../internal/templates/ironingset/IRONING_SET_REFERENCE";
import { IRONING_SET_IRON_BUILD } from "../../internal/templates/ironingset/IRONING_SET_IRON_BUILD";
import { IRONING_SET_BOARD_BUILD } from "../../internal/templates/ironingset/IRONING_SET_BOARD_BUILD";
import { IRONING_SET_COLORS } from "../../internal/templates/ironingset/IRONING_SET_COLORS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareIroningSetPart } from "../../internal/templates/ironingset/declareIroningSetPart";

/** Declares a hand steam iron and a folding standing ironing board. */
export namespace AutoMovieArchetypeIroningSet {
  /** Kinds. */
  export type Kind = "clothesIron" | "ironingBoard";
  /** Public places and controls. */
  export type Affordance =
    | "grip"
    | "soleplate"
    | "heelRest"
    | "steamButton"
    | "steamButtonPush"
    | "dial"
    | "boardTop"
    | "taperedNose"
    | "ironRest"
    | "boardHeight"
    | "outerFrame"
    | "innerFrame";
  /** Iron dimensions. */
  export type IronDimension = "soleLength" | "soleWidth" | "soleThickness" | "bodyHeight" | "handleHeight" | "handleDiameter" | "dialDiameter" | "buttonDiameter" | "buttonTravel" | "mass";
  /** Board dimensions. */
  export type BoardDimension = "height" | "boardLength" | "boardWidth" | "boardThickness" | "noseLength" | "legDiameter" | "restLength" | "mass";
  /** Any dimension. */
  export type Dimension = IronDimension | BoardDimension | "heelWidth" | "buttonAhead" | "dialBehind" | "gripRoom" | "dialTurn" | "noseWidth" | "restWidth" | "rearFoot" | "frontFoot" | "outerFrameWidth" | "innerFrameWidth";
  export interface IIronPoint { readonly across: number; readonly along: number }
  export interface IIronLevel { readonly wide: number; readonly long: number }
  export interface IIronWaist { readonly up: number; readonly wide: number; readonly long: number }
  export interface IIronHeel { readonly crown: number; readonly deep: number }
  export interface IIronBar { readonly front: number; readonly foot: number; readonly bend: number }
  export interface IIronMark { readonly wide: number; readonly high: number; readonly long: number }
  export interface IIronBuild {
    readonly plan: readonly IIronPoint[];
    readonly back: number;
    readonly foot: IIronLevel;
    readonly waist: IIronWaist;
    readonly top: IIronLevel;
    readonly heel: IIronHeel;
    readonly bar: IIronBar;
    readonly button: number;
    readonly dial: number;
    readonly mark: IIronMark;
  }
  export interface IBoardBuild { readonly rest: number; readonly folded: number }
  export const IRON_BUILD: Readonly<IIronBuild> = IRONING_SET_IRON_BUILD;
  export const BOARD_BUILD: Readonly<IBoardBuild> = IRONING_SET_BOARD_BUILD;
  export type IronColored = "shell" | "sole" | "grip" | "button" | "dial" | "mark";
  export type BoardColored = "frame" | "cloth" | "foot";
  export const COLORS: Readonly<{
    clothesIron: Readonly<Record<IronColored, string>>;
    ironingBoard: Readonly<Record<BoardColored, string>>;
  }> = IRONING_SET_COLORS;
  export const REFERENCE: Readonly<{
    clothesIron: Readonly<Record<IronDimension, number>>;
    ironingBoard: Readonly<Record<BoardDimension, number>>;
  }> = IRONING_SET_REFERENCE;
  export const CHOICES = { kind: ["clothesIron", "ironingBoard"] as const } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IIronPartParams extends Readonly<Partial<Record<Exclude<IronDimension, "mass">, PartMeasure>>> {
    readonly kind?: "clothesIron";
    readonly build?: Readonly<Partial<IIronBuild>>;
    readonly colors?: Readonly<Partial<Record<IronColored, string>>>;
    readonly heelWidth?: PartMeasure;
    readonly buttonAhead?: PartMeasure;
    readonly dialBehind?: PartMeasure;
    readonly gripRoom?: PartMeasure;
    readonly dialTurn?: number;
    readonly kg?: number;
  }
  export interface IBoardPartParams extends Readonly<Partial<Record<Exclude<BoardDimension, "mass">, PartMeasure>>> {
    readonly kind: "ironingBoard";
    readonly build?: Readonly<Partial<IBoardBuild>>;
    readonly colors?: Readonly<Partial<Record<BoardColored, string>>>;
    readonly noseWidth?: PartMeasure;
    readonly restWidth?: PartMeasure;
    readonly rearFoot?: PartMeasure;
    readonly frontFoot?: PartMeasure;
    readonly outerFrameWidth?: PartMeasure;
    readonly innerFrameWidth?: PartMeasure;
    readonly kg?: number;
  }
  export type IPartParams = IIronPartParams | IBoardPartParams;
  /** Declare an iron or ironing board standing on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareIroningSetPart(params);
  }
}
