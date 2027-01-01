import { FISHING_ROD_MODELS } from "../../../internal/templates/fishingRod/FISHING_ROD_MODELS";
import { FISHING_ROD_CHOICES } from "../../../internal/templates/fishingRod/FISHING_ROD_CHOICES";
import { FISHING_ROD_REFERENCE } from "../../../internal/templates/fishingRod/FISHING_ROD_REFERENCE";
import { FISHING_ROD_COLORS } from "../../../internal/templates/fishingRod/FISHING_ROD_COLORS";
import { FISHING_ROD_UNITS } from "../../../internal/templates/fishingRod/FISHING_ROD_UNITS";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareFishingRodPart } from "../../../internal/templates/fishingRod/declareFishingRodPart";

/** Declares a fishing rod standing on its butt, with a bending blank. */
export namespace AutoMovieArchetypeFishingRod {
  /** The affordance ids. */
  export type Affordance = "grip" | "tip";

  /** The rod dimensions. */
  export type Dimension = "length" | "mass" | "shaftDiameter" | "gripLength" | "blankDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = FISHING_ROD_UNITS;

  /** The read rods. */
  export type Model = "NJX602MLFS" | "NJX702MLFS" | "NJX702MHFS" | "NJX802MLFS" | "NJX802MHFS" | "NJX802HFS" | "NJX902MLFS";

  /** The length and weight of each read rod. */
  export const MODELS: Readonly<Record<Model, Readonly<Record<"length" | "mass", number>>>> = FISHING_ROD_MODELS;

  /** The names a caller may choose from. */
  export const CHOICES = FISHING_ROD_CHOICES;

  /** The parts that have a color of their own. */
  export type Colored = "handle" | "blank";

  /** The authored colors of a fishing rod. */
  export const COLORS: Readonly<Record<Colored, string>> = FISHING_ROD_COLORS;

  /** The scene id, sizes, bend, handle and colors. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    model?: Model;
    length?: number;
    mass?: number;
    shaftDiameter?: number;
    gripLength?: number;
    blankDiameter?: number;
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference handle shaft diameter. */
  export const REFERENCE: Readonly<Record<"shaftDiameter", number>> = FISHING_ROD_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, bend, handle and mass of a fishing rod. */
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: Model;
    readonly bend?: PartMeasure;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a fishing rod standing on its butt.
   *
   * @param params What differs from the recorded rod.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFishingRodPart(params);
  }
}
