import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { BIN_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeBin/BIN_CONSTANTS";
const { BIN_COLORS, BIN_MODELS, BIN_UNITS } = BIN_CONSTANTS;
import { declareBinPart } from "../../internal/templates/AutoMovieArchetypeBin/declareBinPart";

/** Declares a waste container with a hinged lid, on two wheels or as a dumpster. */
export namespace AutoMovieArchetypeBin {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kinds of container: `wheelieBin` or `dumpster`. */
  export type Kind = "wheelieBin" | "dumpster";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["wheelieBin", "dumpster"];

  /** The affordance ids exposed by bins and dumpsters. */
  export type Affordance =
    | "lid" | "face" | "mouth" | "grip"
    | "wheel-left" | "wheel-right"
    | "pocket-left" | "pocket-right";

  /** Construction dimensions not given by manufacturer sheets. */
  export type ConstructionDimension =
    | "wall" | "bar" | "axle" | "wheelWidth" | "waist"
    | "lidThickness" | "pocketWidth" | "pocketHeight" | "lidTravel";

  /** Every dimension of a bin or dumpster. */
  export type Dimension =
    | "width" | "depth" | "height" | "top" | "overallDepth"
    | "baseDepth" | "handle" | "wheel" | "mass"
    | ConstructionDimension;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BIN_UNITS;

  /** Manufacturer models and their published measurements (SULO, Wastequip). */
  export const MODELS = BIN_MODELS;

  export type Model = keyof typeof MODELS.wheelieBin | keyof typeof MODELS.dumpster;

  /** Authored colors of wheelie bins and dumpsters. */
  export const COLORS = BIN_COLORS;

  /** Discrete choices accepted by a bin. */
  export const CHOICES = { kind: KINDS } as const;

  /** Parameters for declaring a wheeled bin or dumpster as a reusable part. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly model?: Model;
    readonly source?: "published" | "specimen";
    readonly colors?: Readonly<Partial<Record<"body" | "wheel" | "lid", string>>>;
  }

  /** Authored input alias matching {@link IPartParams}. */
  export type IWheelieBinParams = IPartParams;
  export type IDumpsterParams = IPartParams;
  export type IInput = IPartParams;

  /** Declare a two-wheeled bin (with rolling wheel bands) or a front-load dumpster (with fork pockets). */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBinPart(params);
  }
}
