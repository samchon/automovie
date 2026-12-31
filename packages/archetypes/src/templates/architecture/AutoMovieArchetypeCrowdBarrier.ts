import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { CROWD_BARRIER_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeCrowdBarrier/CROWD_BARRIER_CONSTANTS";
const { CROWD_BARRIER_COLORS, CROWD_BARRIER_REFERENCE, CROWD_BARRIER_UNITS } = CROWD_BARRIER_CONSTANTS;
import { declareCrowdBarrierPart } from "../../internal/templates/AutoMovieArchetypeCrowdBarrier/declareCrowdBarrierPart";

/** Declares a steel crowd barrier with feet and pickets. */
export namespace AutoMovieArchetypeCrowdBarrier {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "rail";
  export type Dimension = "height" | "length" | "mass" | "spacing" | "tube" | "foot" | "bottomRail" | "picket";
  export type Colored = "frame";

  export const COLORS: Readonly<Record<Colored, string>> = CROWD_BARRIER_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CROWD_BARRIER_UNITS;
  export const REFERENCE = CROWD_BARRIER_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a steel crowd barrier as a reusable part exposing the `rail` grip site. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCrowdBarrierPart(params);
  }
}
