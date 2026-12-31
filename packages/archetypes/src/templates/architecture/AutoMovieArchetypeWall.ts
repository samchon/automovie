import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { WALL_CONSTANTS } from "../../internal/templates/wall/WALL_CONSTANTS";
import { declareWallPart } from "../../internal/templates/wall/declareWallPart";

const { WALL_FORMS, WALL_MASONRY_MODULE, WALL_UNITS } = WALL_CONSTANTS;

/**
 * Declares a piece of wall, high enough to lean on or low enough to sit on or climb
 * over.
 */
export namespace AutoMovieArchetypeWall {
  export type Kind = "full" | "low";
  export const KINDS: readonly Kind[] = ["full", "low"];

  export interface IForm {
    readonly name: string;
    readonly seat: boolean;
  }
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = WALL_FORMS;
  export type Affordance = "face" | "top" | "seat";
  export type Dimension = "height" | "length" | "thickness" | "mass" | "fractureEnergy";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = WALL_UNITS;

  export interface IBreach {
    readonly centre: number;
    readonly bottom: number;
    readonly width: number;
    readonly height: number;
    readonly block?: Readonly<{ readonly length: number; readonly height: number }>;
  }

  export const MODULE: Readonly<{ readonly length: number; readonly height: number }> = WALL_MASONRY_MODULE;
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    full: { height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250 },
    low: { height: 0.8, length: 2, thickness: 0.3, mass: 600 },
  } as const;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, number | { readonly dimension: string }>>> {
    readonly kind?: Kind;
    readonly source?: "published" | "specimen";
    readonly form?: IForm;
    readonly breach?: IBreach;
    readonly colors?: Readonly<Partial<Record<"wall", string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a full-height or low wall as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWallPart(params);
  }
}
