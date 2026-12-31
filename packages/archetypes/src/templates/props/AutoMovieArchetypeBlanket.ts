import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareBlanketPart } from "../../internal/templates/blanket/declareBlanketPart";

/** Declares a throw, duvet or quilt lying flat with its top edge toward `-Z`. */
export namespace AutoMovieArchetypeBlanket {
  /** Contact places of a blanket. */
  export type Affordance =
    | "leftTopEdge"
    | "topEdge"
    | "rightTopEdge"
    | "bottomEdge"
    | "bottomLeftCorner"
    | "bottomRightCorner"
    | "centerDrape"
    | "foldCenter";

  /** Measurements in metres except `arealMass` in kilograms per square metre. */
  export type Size = "width" | "length" | "thickness" | "arealMass";

  /** The measurements and `fold`, the fold's line from the top edge, metres. */
  export type Dimension = Size | "fold";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m",
    length: "m",
    thickness: "m",
    fold: "m",
    arealMass: "kg/m2",
  };

  /** Source location, kind and authored measurements. */
  export interface IParams extends Record<Size, number> {
    location?: IAutoMovieCompilerLocation;
    kind: Kind;
    id?: string;
    fold?: number;
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    build?: Partial<IBuild>;
    color?: string;
  }

  /** How a blanket's edges round off, as shares of its thickness, and where it is folded. */
  export interface IBuild {
    edge: number;
    shoulder: { height: number; inset: number };
    flat: number;
    foldBand: number;
  }

  /** The edges a blanket has where the author states none. */
  export const BUILD: Readonly<IBuild> = {
    edge: 0.25,
    shoulder: { height: 0.76, inset: 0.35 },
    flat: 1,
    foldBand: 0.1,
  };

  /** Each kind's colour where the author states none. */
  export const COLORS: Readonly<Record<Kind, string>> = {
    throw: "#7c5a43",
    duvet: "#f1f1ee",
    quilt: "#6e8f8a",
  };

  /** The three blanket kinds. */
  export type Kind = "throw" | "duvet" | "quilt";

  /** Lists the accepted kind values. */
  export const KINDS: readonly Kind[] = ["throw", "duvet", "quilt"];

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    throw: {},
    duvet: {},
    quilt: {},
  };

  /** One estimated layout for each kind. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<Size, number>>>> = {
    throw: { width: 1.3, length: 1.7, thickness: 0.02, arealMass: 0.4 },
    duvet: { width: 2, length: 2.2, thickness: 0.08, arealMass: 0.55 },
    quilt: { width: 2, length: 2.2, thickness: 0.025, arealMass: 0.6 },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** A size of a blanket in metres or kg/m², or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a blanket is made of as a part. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, PartMeasure>>> {
    readonly kind?: Kind;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly build?: Partial<IBuild>;
    readonly color?: string;
  }

  /**
   * Declare a blanket lying flat on the origin, its width along `X` and its top edge toward `-Z`.
   *
   * It has edge and corner pinches, `centerDrape`, and `foldCenter` when `fold` is stated.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBlanketPart(params, REFERENCE, BUILD, COLORS);
  }
}
