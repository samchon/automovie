import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareHarpPart } from "../../internal/templates/harp/declareHarpPart";

/** Declares a floor harp. */
export namespace AutoMovieArchetypeHarp {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Places and controls. */
  export type Affordance = `string${number}` | `pin${number}` | "shoulder";

  /** Dimensions. */
  export type Dimension =
    | "height" | "depth" | "shoulderHeight" | "neckRise" | "footHeight"
    | "boxWidth" | "boxThickness" | "pillarDiameter" | "neckWidth" | "stringDiameter" | "mass";

  /** One bend of the neck. */
  export interface INeckPoint { at: number; rise: number; }
  /** Tuning pins in widths of the neck. */
  export interface IPins { aside: number; past: number; thick: number; out: number; }
  /** How a harp is made and strung. */
  export interface IBuild {
    pitches: readonly number[];
    row: Readonly<Record<"from" | "to", number>>;
    neck: readonly INeckPoint[];
    neckHeight: number;
    board: number;
    highest: number;
    pins: IPins;
  }

  /** Default build. */
  export const BUILD: Readonly<IBuild> = {
    pitches: [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84],
    row: { from: 0.1, to: 0.9 },
    neck: [
      { at: 0.15, rise: -0.022 }, { at: 0.3, rise: -0.043 }, { at: 0.45, rise: -0.055 },
      { at: 0.6, rise: -0.053 }, { at: 0.75, rise: -0.038 }, { at: 0.9, rise: -0.016 },
    ],
    neckHeight: 1,
    board: 0.06,
    highest: 0.5,
    pins: { aside: 0.08, past: 0.08, thick: 0.1, out: 0.4 },
  };

  /** Colored parts. */
  export type Colored = "frame" | "soundboard" | "strings" | "pins";
  /** Default colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    frame: "#6b4423", soundboard: "#d4b483", strings: "#e8e4d8", pins: "#b9bcc2",
  };
  /** Units. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", depth: "m", shoulderHeight: "m", neckRise: "m", footHeight: "m",
    boxWidth: "m", boxThickness: "m", pillarDiameter: "m", neckWidth: "m", stringDiameter: "m", mass: "kg",
  };
  /** Reference layout. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    height: 1.25, depth: 0.62, shoulderHeight: 0.85, neckRise: 0.2, footHeight: 0.08,
    boxWidth: 0.26, boxThickness: 0.1, pillarDiameter: 0.045, neckWidth: 0.05, stringDiameter: 0.0012, mass: 9,
  };

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** A floor harp as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHarpPart(params);
  }
}
