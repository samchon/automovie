import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMovieModelBand, IAutoMoviePartAssembly } from "@automovie/interface";

import { LADDER_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeLadder/LADDER_CONSTANTS";
const { LADDER_BANDS, LADDER_COLOR, LADDER_KINDS, LADDER_LEANS, LADDER_UNITS } = LADDER_CONSTANTS;
import { declareLadderPart } from "../../internal/templates/AutoMovieArchetypeLadder/declareLadderPart";

/** Declares a fixed or leaning aluminium ladder. */
export namespace AutoMovieArchetypeLadder {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Kind = "fixed" | "leaning";
  export const KINDS: readonly Kind[] = LADDER_KINDS;
  export type Dimension = keyof typeof LADDER_UNITS;
  export type Affordance = "leftRail" | "rightRail" | `rung${number}`;
  export const COLOR = LADDER_COLOR;
  export const LEANS: Readonly<Record<Kind, number>> = LADDER_LEANS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = LADDER_UNITS;
  export const BANDS: Readonly<Record<Kind, Readonly<Record<"spacing", IAutoMovieModelBand>>>> = LADDER_BANDS;
  export const CHOICES = { kind: KINDS } as const;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly kind?: Kind;
    readonly color?: string;
  }
  export type IInput = IPartParams;

  /** Declare a fixed or leaning ladder as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLadderPart(params);
  }
}
