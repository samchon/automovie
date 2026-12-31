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
  export const IRON_BUILD: Readonly<IIronBuild> = {
    plan: [
      { across: 1, along: 0 },
      { across: 1, along: 0.45 },
      { across: 0.86, along: 0.65 },
      { across: 0.6, along: 0.82 },
      { across: 0.28, along: 0.94 },
    ],
    back: 0.46,
    foot: { wide: 0.94, long: 0.93 },
    waist: { up: 0.45, wide: 0.88, long: 0.88 },
    top: { wide: 0.62, long: 0.73 },
    heel: { crown: 0.25, deep: 0.05 },
    bar: { front: 0.08, foot: 0.17, bend: 0.6 },
    button: 2,
    dial: 0.25,
    mark: { wide: 0.08, high: 0.03, long: 0.4 },
  };
  export const BOARD_BUILD: Readonly<IBoardBuild> = { rest: 0.25, folded: 2.5 };
  export type IronColored = "shell" | "sole" | "grip" | "button" | "dial" | "mark";
  export type BoardColored = "frame" | "cloth" | "foot";
  export const COLORS: Readonly<{
    clothesIron: Readonly<Record<IronColored, string>>;
    ironingBoard: Readonly<Record<BoardColored, string>>;
  }> = {
    clothesIron: { shell: "#3b7ab8", sole: "#c3c7cc", grip: "#24272c", button: "#e05a3a", dial: "#e8e8ea", mark: "#c0392b" },
    ironingBoard: { frame: "#aeb4bb", cloth: "#cdd8e6", foot: "#2d3034" },
  };
  export const REFERENCE: Readonly<{
    clothesIron: Readonly<Record<IronDimension, number>>;
    ironingBoard: Readonly<Record<BoardDimension, number>>;
  }> = {
    clothesIron: { soleLength: 0.26, soleWidth: 0.12, soleThickness: 0.012, bodyHeight: 0.055, handleHeight: 0.06, handleDiameter: 0.03, dialDiameter: 0.035, buttonDiameter: 0.014, buttonTravel: 0.004, mass: 1.4 },
    ironingBoard: { height: 0.9, boardLength: 1.2, boardWidth: 0.38, boardThickness: 0.03, noseLength: 0.3, legDiameter: 0.025, restLength: 0.22, mass: 6 },
  };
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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareIroningSetPart(params, REFERENCE, IRON_BUILD, BOARD_BUILD, COLORS);
  }
}
