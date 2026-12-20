import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { WOODEN_DUMMY_UNITS } from "../../internal/training-apparatus/WOODEN_DUMMY_UNITS";
import { createWoodenDummyArchetype } from "../../internal/training-apparatus/createWoodenDummyArchetype";

/** Constructs the wooden dummy archetype from its recipe. */
export namespace AutoMovieArchetypeWoodenDummy {
  /**
   * A wing chun wooden dummy: an upright trunk with two upper arms, a middle arm
   * below them and one leg angled down to the floor, all toward `+Z`.
   *
   * The origin is on the floor under the trunk's axis, `+Y` up, the arms and the
   * leg reaching toward `+Z`, the side the trainee stands on. Its affordances are
   * the surfaces a strike lands on: `trunk`, the trunk's face between the upper
   * and middle arms; `armLeft` and `armRight`, the upper arms' ends, `armMiddle`
   * the middle arm's, and `leg`, the leg's knee where it bends down. The upright trunk faces forward and the arm contacts lie on the top rims. The shoulder height and limb placement come from the mounted specimen.
   *
   * @param params Measurements and source for one apparatus.
   * @param seed Selects any unspecified catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWoodenDummy.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWoodenDummy.Affordance,
    AutoMovieArchetypeWoodenDummy.Dimension
  > {
    return createWoodenDummyArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `trunk`: the trunk's face between the upper and middle arms, along `+Z`.
   * - `armLeft`, `armRight`: the top of each upper arm near its end.
   * - `armMiddle`: the top of the middle arm near its end.
   * - `leg`: the leg's knee, facing up and forward.
   */
  export type Affordance =
    | "trunk"
    | "armLeft"
    | "armRight"
    | "armMiddle"
    | "leg";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the trunk's.
   * - `diameter`: the trunk's.
   * - `arm`: how far an arm protrudes from the trunk.
   * - `leg`: how far the leg reaches forward of the trunk.
   * - `shoulder`: the upper arms' height above the floor.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "arm"
    | "leg"
    | "shoulder"
    | "upperDrop" | "lowerDrop" | "armRadius" | "legRadius" | "root" | "tip" | "kneeReach" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WOODEN_DUMMY_UNITS;

  /** Measurements of the installed apparatus. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `woodenDummy` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS = {} as const;
}
