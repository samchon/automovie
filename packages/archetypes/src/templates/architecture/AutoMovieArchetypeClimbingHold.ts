import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { CLIMBING_HOLD_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeClimbingHold/CLIMBING_HOLD_CONSTANTS";
const { CLIMBING_HOLD_COLOR, CLIMBING_HOLD_REFERENCE, CLIMBING_HOLD_UNITS } = CLIMBING_HOLD_CONSTANTS;
import { declareClimbingHoldPart } from "../../internal/templates/AutoMovieArchetypeClimbingHold/declareClimbingHoldPart";

/** Declares a ledge on a wall for the hands and toes of a climber. */
export namespace AutoMovieArchetypeClimbingHold {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "grip" | "toe";
  export type Dimension = "width" | "rise" | "depth" | "mass";

  export const COLOR = CLIMBING_HOLD_COLOR;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CLIMBING_HOLD_UNITS;
  export const REFERENCE = CLIMBING_HOLD_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly color?: string;
  }
  export type IInput = IPartParams;

  /** Declare a wall-mounted climbing hold as a reusable part exposing `grip` and `toe` sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClimbingHoldPart(params);
  }
}
