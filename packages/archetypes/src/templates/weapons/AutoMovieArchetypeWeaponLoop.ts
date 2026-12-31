import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareWeaponLoopPart } from "../../../internal/templates/weapons/declareWeaponLoopPart";

/** A leather belt loop or back sleeve for carrying a weapon. */
export namespace AutoMovieArchetypeWeaponLoop {
  export type Kind = "belt" | "back";
  export const KINDS: readonly Kind[] = ["belt", "back"];
  export type Affordance = "mount" | "belt";
  export type Dimension = "aperture" | "length" | "wall" | "strap" | "strapWidth" | "mass" | "passes";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    aperture: "m", length: "m", wall: "m", strap: "m", strapWidth: "m", mass: "kg", passes: "m",
  };
  export const MODELS = {
    belt: {
      safariland692s: { aperture: 0.035 },
      rothco: { aperture: 0.0381 },
      highSpeedGear: { aperture: 0.0381 },
    },
  } as const;
  export const COLOR: string = "#3a2a1e";
  export const BANDS: Readonly<Record<Kind, Readonly<Record<string, never>>>> = { belt: {}, back: {} };
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = {
    belt: { aperture: 0.0381, length: 0.032, wall: 0.008, strap: 0.08, strapWidth: 0.04, mass: 0.085 },
    back: { aperture: 0.08, length: 0.3, wall: 0.008, strap: 0.2, strapWidth: 0.04, mass: 0.35 },
  } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly model?: string;
    readonly section?: "round" | "square";
    readonly strapAt?: "above" | "middle";
    readonly aperture?: PartMeasure;
    readonly length?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly strap?: PartMeasure;
    readonly strapWidth?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly color?: string;
  }

  /** Declare a weapon loop with mount and belt places. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWeaponLoopPart(params);
  }
}
