import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareUprightPianoPart } from "../../internal/templates/upright-piano/declareUprightPianoPart";

/** Declares an upright piano whose keys, pedals and lids move. */
export namespace AutoMovieArchetypeUprightPiano {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** How a piano is made. */
  export interface IBuild {
    panel: number;
    back: number;
    keys: number;
    lowest: number;
    keyBlocks: boolean;
    fall: number;
    open: number;
    pedals: 1 | 2 | 3;
    neck: number;
    play: number;
  }

  /** Sizes and hinge travel of every pedal. */
  export interface IPedal {
    right: number;
    restHeight: number;
    projection: number;
    width: number;
    depth: number;
    thickness: number;
    travel: number;
  }

  /** Default build. */
  export const BUILD: Readonly<IBuild> = {
    panel: 0.02, back: 0.12, keys: 88, lowest: 21, keyBlocks: true,
    fall: 90, open: 90, pedals: 2, neck: 0.5, play: 0.003,
  };

  /** Colored parts. */
  export type Colored = "case" | "pedal" | "white" | "black";
  /** Default colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    case: "#232528", pedal: "#c9a84c", white: "#f2efe8", black: "#181a1d",
  };

  /** Dimensions. */
  export type Dimension =
    | "blackLength" | "blackRise" | "depth" | "dip" | "height" | "keyHeight"
    | "keyLength" | "keys" | "mass" | "octave" | "width";

  /** Units. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    blackLength: "m", blackRise: "m", depth: "m", dip: "m", height: "m",
    keyHeight: "m", keyLength: "m", keys: "", mass: "kg", octave: "m", width: "m",
  };

  /** Affordance ids. */
  export type Affordance =
    | `${"damper" | "middle" | "soft"}Pedal`
    | `${"damper" | "middle" | "soft"}PedalHinge`
    | "keybed" | "lid" | "topLid" | `key${number}`;

  /** Reference measurements. */
  export const REFERENCE = {
    width: 1.53, height: 1.21, depth: 0.61, mass: 228, keyHeight: 0.7112,
    octave: 0.165, keyLength: 0.15, blackLength: 0.095, dip: 0.01, blackRise: 0.0127,
    white: 0.02, blackWidth: 0.0137, gap: 0.001, cheek: 0.06, fallboard: 0.015, bedThickness: 0.04,
    pedal: { right: 0.09, restHeight: 0.067, projection: 0.095, width: 0.047, depth: 0.115, thickness: 0.012, travel: 7.256747307537 },
  } as const;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<keyof typeof REFERENCE, "mass" | "pedal">, PartMeasure>>> {
    readonly pedal?: Readonly<Partial<Record<keyof IPedal, PartMeasure>>>;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly kg?: number;
  }

  /** An upright piano as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareUprightPianoPart(params);
  }
}
