import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SURFBOARD_MODELS } from "../../../internal/wearable-geometry/SURFBOARD_MODELS";
import { SURFBOARD_UNITS } from "../../../internal/wearable-geometry/SURFBOARD_UNITS";
import { createSurfboardArchetype } from "../../../internal/wearable-geometry/createSurfboardArchetype";

/** Public operations for Auto Movie Archetype Surfboard. */
export namespace AutoMovieArchetypeSurfboard {
  /**
   * A shortboard lying flat on the ground, its length along `Z` and its nose
   * toward `-Z`.
   *
   * It is one of the maker's three boards read, whole: the model given, or one
   * drawn from the seed. `deck` is its top, the surface the feet stand on and
   * the chest lies on. The author gives the rider's places on it. `rail` is the carry grip on the `+X` edge. Both lower rail lines can be
   * sampled on a moving prop.
   *
   * @param params The board and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSurfboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSurfboard.Affordance,
    AutoMovieArchetypeSurfboard.Dimension
  > {
    return createSurfboardArchetype(params, seed);
  }

  /**
   * The boards read, Lost's Driver 2.0 by length: `5'10`, `6'0` and `6'2`.
   */
  export type Model = "5'10" | "6'0" | "6'2";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`, `width`, `thickness`: the board's, its model's.
   * - `mass`: kilograms.
   * - `frontFoot`, `rearFoot`: the middle of each foot's place, ahead of and
   *   behind the board's middle.
   * - `palmAhead`, `palmSpacing`: the two palms' places ahead of the middle, and
   *   between their middles.
   * - `proneBehind`: the middle of the trunk's place behind the board's middle.
   */
  export type Dimension =
    | "length"
    | "width"
    | "thickness"
    | "mass"
    | "frontFoot"
    | "rearFoot"
    | "palmAhead"
    | "palmSpacing"
    | "proneBehind";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SURFBOARD_UNITS;

  /**
   * Each board's figures, metres, the default first: Lost Driver 2.0 size
   * chart, 5'10 x 18.75 x 2.36 in, 6'0 x 19.18 x 2.40 in, 6'2 x 19.50 x 2.50 in
   * (https://lostsurfboards.com/surfboards/driver/).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = SURFBOARD_MODELS;

  /**
   * The affordance ids:
   *
   * - `deck`: the top, the surface the feet and the chest meet.
   * - `rail`: the `+X` edge at the board's middle and half its thickness, a
   *   handle whose `+X` runs along the edge and whose aperture is the
   *   thickness.
   * - `prone`: the deck patch the trunk lies on, `proneBehind` the middle.
   * - `leftPalm`, `rightPalm`: the palms' deck patches for a surfer facing the
   *   nose, `palmSpacing` apart and `palmAhead` of the middle.
   * - `frontStance`, `rearStance`: the feet's deck patches, `frontFoot` ahead of
   *   the middle and `rearFoot` behind it.
   * - `leftRail`, `rightRail`: the lower long edges for pose readings.
   */
  export type Affordance =
    | "deck"
    | "prone"
    | "leftPalm"
    | "rightPalm"
    | "rail"
    | "frontStance"
    | "rearStance"
    | "leftRail"
    | "rightRail";

  /** The board, its measured mass and the rider's places on it. */
  export interface IParams
    extends Record<Exclude<Dimension, "length" | "width" | "thickness">, number> {
    location: IAutoMovieCompilerLocation;

    /** Which board; drawn from the seed when absent. */
    model?: Model;

    /** The model's id, unique in a scene; `surfboard` when absent. */
    id?: string;
  }
}
