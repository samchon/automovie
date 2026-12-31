import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareLongGunPart } from "../../../internal/templates/weapons/declareLongGunPart";

/** A carbine, shotgun, musket, rifle or lever-action long gun. */
export namespace AutoMovieArchetypeLongGun {
  export type Kind = "carbine" | "shotgun" | "musket" | "rifle" | "leverAction";
  export const KINDS: readonly Kind[] = ["carbine", "shotgun", "musket", "rifle", "leverAction"];
  export const NAMES: Readonly<Record<Kind, string>> = {
    carbine: "carbine", shotgun: "shotgun", musket: "musket", rifle: "rifle", leverAction: "lever-action rifle",
  };
  export interface IForm { readonly name: string; }
  export const FORMS = {
    carbine: { name: "carbine" }, shotgun: { name: "shotgun" }, musket: { name: "musket" },
    rifle: { name: "rifle" }, leverAction: { name: "lever-action rifle" },
  } as const;
  export interface IBuild { readonly foreEndLength: number; readonly pipeline: number; }
  export const BUILD: Readonly<IBuild> = { foreEndLength: 0.2, pipeline: 0.1 };
  export const CALIBRES: Readonly<Record<Exclude<Kind, "musket">, number>> = {
    carbine: 0.011, shotgun: 0.0185, rifle: 0.00792, leverAction: 0.0117,
  };
  export const LOCK = { pipe: 0.04, pipes: 4, band: 0.0078125 } as const;
  export type Affordance =
    | "action" | "bayonet" | "bayonetEntry" | "bolt" | "boltSlide" | "butt" | "chamber"
    | "cock" | "ejection" | "foreEnd" | "frizzen" | "frontSight" | "grip" | "hammer"
    | "lever" | "magazine" | "mouth" | "pan" | "pipe" | "pump" | "ramrod" | "sight"
    | "spur" | "stock" | "trigger" | "triggerFace";
  export type Dimension =
    | "length" | "barrel" | "stockWidth" | "stockHeight" | "stockDrop" | "triggerTravel"
    | "windage" | "plug" | "foreEndLength" | "foreEndDiameter" | "handRoom" | "pull" | "mass";
  export type Colored = "stock" | "steel" | "brass" | "wood";
  export const COLORS: Readonly<Record<Colored, string>> = {
    stock: "#6b4a2f", steel: "#2c2f33", brass: "#b08d57", wood: "#6b4a2f",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", barrel: "m", stockWidth: "m", stockHeight: "m", stockDrop: "m",
    triggerTravel: "m", windage: "m", plug: "m", foreEndLength: "m", foreEndDiameter: "m",
    handRoom: "m", pull: "m", mass: "kg",
  };
  export const MODELS = { carbine: {}, shotgun: {}, musket: {}, rifle: {}, leverAction: {} } as const;
  export const BANDS = { carbine: {}, shotgun: {}, musket: {}, rifle: {}, leverAction: {} } as const;
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    carbine: { mass: 3.13, length: 30.5 * 0.0254 },
    shotgun: { mass: 3.18, length: 39.5 * 0.0254 },
    musket: { mass: 4.54, length: 1.473 },
    rifle: { mass: 9 * 0.45359237, length: 43.5 * 0.0254 },
    leverAction: { mass: 7.5 * 0.45359237, length: 38.625 * 0.0254 },
  } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly model?: string;
    readonly length?: PartMeasure;
    readonly barrel?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly lock?: Readonly<Record<string, unknown>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly [key: string]: unknown;
  }

  /** Declare a long gun with its stock, barrel, action places and controls. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLongGunPart(params);
  }
}
