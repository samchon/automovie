import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CANOE_PADDLE_BANDS } from "../../../internal/watercraft-geometry/CANOE_PADDLE_BANDS";
import { CANOE_PADDLE_UNITS } from "../../../internal/watercraft-geometry/CANOE_PADDLE_UNITS";
import { createCanoePaddleArchetype } from "../../../internal/watercraft-geometry/createCanoePaddleArchetype";

/** Constructs the canoe paddle archetype from its recipe. */
export namespace AutoMovieArchetypeCanoePaddle {
  /**
   * Build a single-blade wooden canoe paddle with a transverse T-grip.
   *
   * The blade points along local `-X`. `shaftGrip` lies along the shaft, the
   * author's `gripSetback` from the blade. The transverse `topGrip` is at the
   * `+X` end. `bladeTip` marks the opposite end.
   *
   * @param params The lower hand's setback, with an optional scene ID and
   *   explicit reference figures in the units of {@link UNITS}.
   * @param seed Optional seed for the factory. The dimension bands are fixed.
   * @returns The model declaration with its authored contacts.
   */
  export function create(
    params: AutoMovieArchetypeCanoePaddle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCanoePaddle.Affordance,
    AutoMovieArchetypeCanoePaddle.Dimension
  > {
    return createCanoePaddleArchetype(params, seed);
  }

  /**
   * `shaftGrip` is the lower grip, `topGrip` the T-grip, and `bladeTip` the wet
   * end.
   */
  export type Affordance = "shaftGrip" | "topGrip" | "bladeTip";
  /**
   * Overall length, blade dimensions and `gripSetback` in metres, mass in
   * kilograms.
   */
  export type Dimension =
    | "length"
    | "bladeLength"
    | "bladeWidth"
    | "gripSetback"
    | "mass";
  /** The lower hand's setback, with values equal to the figures in {@link BANDS}. */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "gripSetback">, number>
  > {
    readonly location: IAutoMovieCompilerLocation;
    /** From the blade's shoulder to the middle of the lower hand, metres. */
    readonly gripSetback: number;
    /** Scene subject ID. Defaults to `canoePaddle`. */
    id?: string;
  }
  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CANOE_PADDLE_UNITS;
  /** Fixed 56-inch model envelope, blade dimensions and product mass. */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "gripSetback">, IAutoMovieModelBand>
  > = CANOE_PADDLE_BANDS;
}
