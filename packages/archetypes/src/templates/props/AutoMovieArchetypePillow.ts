import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declarePillowPart } from "../../internal/templates/pillow/declarePillowPart";

/** Declares a bed pillow or a throw cushion lying on its broad face. */
export namespace AutoMovieArchetypePillow {
  /** Contact places of a pillow. */
  export type Affordance = "restFace" | "centerHug" | "leftCornerGrip" | "rightCornerGrip";

  /** Measurements in metres except `mass` in kilograms. */
  export type Dimension = "width" | "length" | "thickness" | "seam" | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", thickness: "m", seam: "m", mass: "kg",
  };

  /** The pillow kinds. */
  export type Kind = "bed" | "throwCushion";

  /** Lists the kind values accepted. */
  export const KINDS: readonly Kind[] = ["bed", "throwCushion"];

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    bed: {}, throwCushion: {},
  };

  /** Reference measurements and masses for each kind. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<Dimension, number>>>> = {
    bed: { width: 0.6, length: 0.4, thickness: 0.14, seam: 0.012, mass: 0.9 },
    throwCushion: { width: 0.45, length: 0.45, thickness: 0.15, seam: 0.01, mass: 0.6 },
  };

  /** Default colours of each kind. */
  export const COLORS: Readonly<Record<Kind, string>> = {
    bed: "#eef0f4", throwCushion: "#8f6f9f",
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** How a pillow is stuffed and where its corners are taken. */
  export interface IBuild {
    swelling: ISwelling;
    corner: number;
  }

  /** The swelling of the broad faces. */
  export interface ISwelling {
    rows: readonly ISwellingRow[];
    side: number;
  }

  /** The faces at one place between the middle and a side. */
  export interface ISwellingRow { at: number; rise: number }

  /** The build where the author states none. */
  export const BUILD: Readonly<IBuild> = {
    swelling: { rows: [{ at: 0, rise: 1 }, { at: 0.5, rise: 0.9 }, { at: 1, rise: 0.5 }], side: 0.85 },
    corner: 0.46,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Source location, kind and authored measurements for the create-style compatibility type. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    kind: Kind;
    name?: string;
    color?: string;
    id?: string;
    squeeze?: IAutoMovieModelYieldSqueeze;
    build?: Partial<IBuild>;
  }

  /** What a pillow is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly kg?: number;
    readonly color?: string;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly build?: Partial<IBuild>;
  }

  /** Declare a stuffed pillow lying on its broad face at the origin. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePillowPart(params, REFERENCE, BUILD, COLORS);
  }
}
