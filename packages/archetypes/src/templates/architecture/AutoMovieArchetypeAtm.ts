import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { ATM_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeAtm/ATM_CONSTANTS";
const { ATM_BANDS, ATM_BUILD, ATM_COLORS, ATM_REFERENCE, ATM_UNITS } = ATM_CONSTANTS;
import { declareAtmPart } from "../../internal/templates/AutoMovieArchetypeAtm/declareAtmPart";

/** Declares a freestanding cash machine with keypad, slots and recessed screen. */
export namespace AutoMovieArchetypeAtm {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = "width" | "height" | "depth" | "mass";
  export type Colored = "cabinet" | "screen" | "fitting" | "key" | "cancel" | "clear" | "enter" | "bezel";
  export type Affordance =
    | "front" | "side" | "face" | "cardReader" | "cash" | "receipt"
    | "key0" | "key1" | "key2" | "key3" | "key4" | "key5" | "key6" | "key7" | "key8" | "key9"
    | "keyCancel" | "keyClear" | "keyEnter";

  export interface IKey {
    readonly id: string;
    readonly column: number;
    readonly row: number;
    readonly color?: "cancel" | "clear" | "enter";
  }

  export interface ISlot {
    readonly side: 1 | -1;
    readonly fromKey: number;
    readonly y: number;
    readonly depth: number;
    readonly width: number;
    readonly height: number;
  }

  export interface IBuild {
    readonly density: number;
    readonly fittingDensity: number;
    readonly pocket: number;
    readonly bezel: number;
    readonly shelf: { readonly top: number; readonly out: number; readonly thickness: number };
    readonly keypad: {
      readonly height: number;
      readonly depth: number;
      readonly pitch: number;
      readonly cap: number;
      readonly proud: number;
      readonly travel: number;
      readonly margin: number;
      readonly keys: readonly IKey[];
    };
    readonly slots: Readonly<Record<"cardReader" | "cash" | "receipt", ISlot>>;
    readonly screen: { readonly y: number; readonly depth: number; readonly width: number; readonly height: number };
  }

  /** NCR SelfServ 32 build. */
  export const BUILD: Readonly<IBuild> = ATM_BUILD;

  export const COLORS: Readonly<Record<Colored, string>> = ATM_COLORS;

  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = ATM_UNITS;

  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = ATM_BANDS;

  export const REFERENCE = ATM_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly sizes?: "published" | "specimen";
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a freestanding cash machine with keypad, slots and recessed screen. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAtmPart(params);
  }
}
