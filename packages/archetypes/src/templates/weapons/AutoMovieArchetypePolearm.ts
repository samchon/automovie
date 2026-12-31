import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePolearmPart } from "../../../internal/templates/weapons/declarePolearmPart";

/** A staff, spear or lance with its shaft and optional head. */
export namespace AutoMovieArchetypePolearm {
  export type Kind = "staff" | "spear" | "lance";
  export const KINDS: readonly Kind[] = ["staff", "spear", "lance"];
  export interface IForm { readonly name: string; readonly head: boolean; }
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = {
    staff: { name: "staff", head: false }, spear: { name: "spear", head: true }, lance: { name: "lance", head: true },
  };
  export const LANCE_LENGTH: number = 2.76;
  export const MODELS = { staff: {}, spear: {}, lance: {} } as const;
  export type Affordance = "shaftGrip" | "tip" | "point" | "butt" | "grip";
  export type Dimension = "length" | "diameter" | "headLength" | "headWidth" | "mass";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", diameter: "m", headLength: "m", headWidth: "m", mass: "kg",
  };
  export const REFERENCE = {
    staff: { length: 2.25, mass: 1.4 }, spear: { length: 3.04, mass: 1.93 }, lance: { length: 2.76, mass: 2.19 },
  } as const;
  export const BANDS = { staff: {}, spear: {}, lance: {} } as const;
  export type Colored = "shaft" | "head";
  export const COLORS: Readonly<Record<Colored, string>> = { shaft: "#8a6a44", head: "#8a8d91" };
  export const CHOICES = { kind: KINDS } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly model?: string;
    readonly length?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly headLength?: PartMeasure;
    readonly headWidth?: PartMeasure;
    readonly headMass?: PartMeasure;
    readonly headKg?: PartMeasure;
    readonly gripHeight?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly handle?: unknown;
    readonly head?: unknown;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a polearm with its shaft, head and places. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePolearmPart(params);
  }
}
