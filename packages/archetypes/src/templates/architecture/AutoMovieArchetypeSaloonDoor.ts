import { SALOON_DOOR_CHOICES } from "../../internal/templates/saloon-door/SALOON_DOOR_CHOICES";
import type { AutoMovieModelUnit, IAutoMovieModelOption, IAutoMovieModelValue, IAutoMoviePartAssembly } from "@automovie/interface";

import { SALOON_DOOR_CONSTANTS } from "../../internal/templates/saloon-door/SALOON_DOOR_CONSTANTS";
import { declareSaloonDoorPart } from "../../internal/templates/saloon-door/declareSaloonDoorPart";

const {
  SALOON_DOOR_BANDS,
  SALOON_DOOR_BUILD,
  SALOON_DOOR_OPENINGS,
  SALOON_DOOR_UNITS,
} = SALOON_DOOR_CONSTANTS;

/** Constructs paired swinging saloon door leaves in a fixed passage. */
export namespace AutoMovieArchetypeSaloonDoor {
  export type Affordance = "leftLeaf" | "rightLeaf" | "leftPush" | "rightPush" | "passage";
  export type Dimension = "opening" | "height" | "thickness" | "gap" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SALOON_DOOR_UNITS;
  export type Opening = keyof typeof SALOON_DOOR_OPENINGS;
  export const OPENINGS: Readonly<Record<Opening, IAutoMovieModelOption<Dimension>>> = SALOON_DOOR_OPENINGS;

  export interface ISpring {
    readonly stiffness: number;
    readonly damping: number;
    readonly friction: number;
  }
  export interface IBuild {
    readonly swing: number;
    readonly jamb: number;
    readonly meeting: number;
    readonly spring: ISpring;
  }
  export const BUILD: Readonly<IBuild> = SALOON_DOOR_BUILD;
  export const BANDS: Readonly<Record<"height" | "thickness", IAutoMovieModelValue>> = SALOON_DOOR_BANDS;
  export const CHOICES = SALOON_DOOR_CHOICES;
  export const REFERENCE = { gap: 0.4572, mass: 8 } as const;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, number | { readonly dimension: string }>>> {
    readonly size?: Opening;
    readonly sizes?: "published" | "specimen";
    readonly build?: Partial<IBuild>;
    readonly color?: string;
  }
  export type IInput = IPartParams;

  /** Declare paired swinging saloon doors as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSaloonDoorPart(params);
  }
}
