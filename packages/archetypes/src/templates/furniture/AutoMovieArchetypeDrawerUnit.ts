import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareDrawerUnitPart } from "../../internal/templates/drawer-unit/declareDrawerUnitPart";

/** Chests of drawers and filing cabinets with individual slides. */
export namespace AutoMovieArchetypeDrawerUnit {
  export type Kind = "chest" | "filingCabinet";
  export type Dimension = "width" | "height" | "depth" | "travel" | "slideLength" | "mass";
  export type Affordance = "push" | "top" | `drawer${number}` | `slide${number}` | `pull${number}`;
  export type IPartParams = Record<string, unknown>;
  export type IParams = Record<string, unknown>;
  export const KINDS: readonly Kind[] = ["chest", "filingCabinet"];
  export const CHOICES = { kind: KINDS, model: ["3832-E12", "3832-E14", "3832-E16"] } as const;
  export const REFERENCE = {
    chest: { mass: 35, height: 0.9 },
    filingCabinet: { mass: 50, width: 0.381, depth: 0.635, height: 1.3208, travel: 0.5969 },
  } as const;

  /** Declare a chest or filing cabinet as a part whose sites carry {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDrawerUnitPart(params);
  }
}
