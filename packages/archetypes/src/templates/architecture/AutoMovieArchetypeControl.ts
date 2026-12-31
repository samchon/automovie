import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { CONTROL_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeControl/CONTROL_CONSTANTS";
const { CONTROL_BANDS, CONTROL_COLORS, CONTROL_DIAL, CONTROL_LEVERS, CONTROL_REFERENCE, CONTROL_SELECTOR, CONTROL_UNITS } = CONTROL_CONSTANTS;
import { declareControlPart } from "../../internal/templates/AutoMovieArchetypeControl/declareControlPart";

/** Declares a control on a panel that a hand turns or tilts, a dial or a lever. */
export namespace AutoMovieArchetypeControl {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  export type Kind = "lever" | "dial";
  export const KINDS: readonly Kind[] = ["lever", "dial"];

  export type LeverDimension = "length" | "knob" | "arm" | "hub" | "bore" | "mass";

  export type Affordance = "knob" | "shaft" | "dial";

  export type Dimension =
    | "height" | LeverDimension | "rise" | "radius" | "head" | "proud" | "turn" | "reverse";

  export type Source = "published" | "specimen";

  /** Elesa+Ganter DIN 6337 ball levers, type L. */
  export const LEVERS = CONTROL_LEVERS;

  export type Lever = keyof typeof LEVERS;

  export interface ISelector {
    readonly head: number;
    readonly proud: number;
    readonly turn: number;
    readonly mass: number;
  }

  /** Schneider Electric Harmony XB4 ZB4BD3 selector head. */
  export const SELECTOR: Readonly<ISelector> = CONTROL_SELECTOR;

  export interface IDialBuild {
    readonly bezel: number;
    readonly barLength: number;
    readonly barWidth: number;
  }

  export const DIAL: Readonly<IDialBuild> = CONTROL_DIAL;

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CONTROL_UNITS;

  export const COLORS = CONTROL_COLORS;

  export const BANDS: Readonly<Record<"height", IAutoMovieModelBand>> = CONTROL_BANDS;

  export const CHOICES = { kind: KINDS } as const;

  export const REFERENCE = CONTROL_REFERENCE;

  export interface IPartOptions {
    readonly source?: Source;
    readonly mass?: Measure;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  export interface ILeverPartParams
    extends IPartOptions,
      Readonly<Partial<Record<"height" | "length" | "knob" | "arm" | "hub" | "bore" | "rise" | "turn" | "reverse", Measure>>> {
    readonly kind: "lever";
    readonly lever?: Lever;
    readonly colors?: Readonly<Partial<Record<"lever" | "knob", string>>>;
  }

  export interface IDialPartParams
    extends IPartOptions,
      Readonly<Partial<Record<"height" | "head" | "proud" | "turn" | "reverse", Measure>>> {
    readonly kind: "dial";
    readonly build?: Readonly<Partial<IDialBuild>>;
    readonly colors?: Readonly<Partial<Record<"head" | "bar", string>>>;
  }

  export type ILeverParams = ILeverPartParams;
  export type IDialParams = IDialPartParams;
  export type IPartParams = ILeverPartParams | IDialPartParams;
  export type IInput = IPartParams;

  /** Declare a ball lever or selector dial on a panel in the `XY` plane, toward `+Z`. */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareControlPart(params);
  }
}
