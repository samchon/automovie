import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { GATE_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeGate/GATE_CONSTANTS";
const { GATE_BANDS, GATE_BUILD, GATE_COLORS, GATE_KINDS, GATE_PASSAGES, GATE_REFERENCE, GATE_UNITS } = GATE_CONSTANTS;
import { declareGatePart } from "../../internal/templates/AutoMovieArchetypeGate/declareGatePart";

/** Declares a tripod turnstile or a two-cabinet speed gate. */
export namespace AutoMovieArchetypeGate {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Kind = "turnstile" | "speedGate";
  export const KINDS: readonly Kind[] = GATE_KINDS;
  export type Affordance = "barrierArm" | "armBar" | "leftWing" | "rightWing" | "release" | "passage" | "top";
  export type Dimension = keyof typeof GATE_UNITS;
  export type Colored = keyof typeof GATE_COLORS;
  export interface IBuild {
    readonly hub: { readonly reach: number; readonly radius: number; readonly turn: number };
    readonly wing: { readonly foot: number; readonly post: number; readonly gap: number; readonly swing: number };
  }
  export const BUILD: Readonly<IBuild> = GATE_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = GATE_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = GATE_UNITS;
  export const PASSAGES = GATE_PASSAGES;
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>> = GATE_BANDS;
  export const REFERENCE = GATE_REFERENCE;
  export const CHOICES = { kind: KINDS } as const;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly sizes?: "published" | "specimen";
    readonly lane?: string;
    readonly build?: Readonly<{
      readonly hub?: Partial<IBuild["hub"]>;
      readonly wing?: Partial<IBuild["wing"]>;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a tripod turnstile or two-cabinet speed gate as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGatePart(params);
  }
}
