import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { MIRROR_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeMirror/MIRROR_CONSTANTS";
const { MIRROR_BANDS, MIRROR_BUILD, MIRROR_COLORS, MIRROR_REFERENCE, MIRROR_SIZES, MIRROR_UNITS } = MIRROR_CONSTANTS;
import { declareMirrorPart } from "../../internal/templates/AutoMovieArchetypeMirror/declareMirrorPart";

/** Declares a framed mirror on a wall, or a cheval mirror on the floor. */
export namespace AutoMovieArchetypeMirror {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kinds of mirror: `wall` or `cheval`. */
  export type Kind = "wall" | "cheval";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["wall", "cheval"];

  /** Standard sizes by kind. */
  export const SIZES = MIRROR_SIZES;

  /** The read size names each kind selects from in {@link SIZES}. */
  export interface IKindSizes {
    wall: keyof typeof SIZES.wall;
    cheval: never;
  }

  /** A wall mirror's standard size name. */
  export type Size = IKindSizes[Kind];

  /** The affordance ids: `face` and `tilt`. */
  export type Affordance = "face" | "tilt";

  /** The free dimensions, metres unless stated. */
  export type Dimension =
    | "width" | "height" | "bottom" | "frame" | "offset"
    | "depth" | "panel" | "foot" | "post" | "pivot"
    | "tilt" | "glass" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = MIRROR_UNITS;

  /** Authored colors of wall and cheval mirrors. */
  export const COLORS = MIRROR_COLORS;

  /** How a standing mirror is made. */
  export interface IBuild {
    readonly play: number;
    readonly pin: number;
    readonly rail: number;
  }

  /** The build of a standing mirror whose author states none; an estimate. */
  export const BUILD: Readonly<IBuild> = MIRROR_BUILD;

  /** The published figure of each free dimension, by kind. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>> = MIRROR_BANDS;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = MIRROR_REFERENCE;

  /** Shared options of both kinds of mirror part. */
  export interface IPartOptions {
    readonly source?: "published" | "specimen";
    readonly mass?: Measure;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Parameters for a wall-mounted framed mirror. */
  export interface IWallPartParams
    extends IPartOptions,
      Readonly<Partial<Record<"width" | "height" | "bottom" | "frame" | "offset" | "glass", Measure>>> {
    readonly kind: "wall";
    readonly size?: IKindSizes["wall"];
    readonly colors?: Readonly<Partial<Record<"frame" | "glass", string>>>;
  }

  /** Parameters for a freestanding cheval mirror. */
  export interface IChevalPartParams
    extends IPartOptions,
      Readonly<Partial<Record<"width" | "height" | "depth" | "panel" | "foot" | "post" | "pivot" | "glass" | "tilt", Measure>>> {
    readonly kind: "cheval";
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<"wood" | "iron" | "glass", string>>>;
  }

  /** What a mirror part is made to. */
  export type IPartParams = IWallPartParams | IChevalPartParams;

  /** Authored input alias matching {@link IPartParams}. */
  export type IInput = IPartParams;

  /** Declare a wall-mounted or cheval mirror as a composable part. */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareMirrorPart(params);
  }
}
