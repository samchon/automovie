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
   * the chest lies on. An author who wants fixed places on it for a rider gives
   * their distances, and a board without them has the deck alone. `rail` is the
   * carry grip on the `+X` edge. Both lower rail lines can be sampled on a
   * moving prop.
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
   *   behind the board's middle. Each is optional.
   * - `palmAhead`, `palmSpacing`: the two palms' places ahead of the middle, and
   *   between their middles. State both or neither.
   * - `proneBehind`: the middle of the trunk's place behind the board's middle.
   *   Optional.
   */
  export type Dimension = "length" | "width" | "thickness" | "mass" | Place;

  /** The distances that give a rider's places on the deck. */
  export type Place =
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
   * Each board's figures, metres: Lost Driver 2.0 size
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
   * - `leftRail`, `rightRail`: the lower long edges for pose readings, on the
   *   left and right of a surfer facing the nose.
   *
   * The model has a rider's place only when its distances are given.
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

  /** The board, its measured mass and any fixed places on it for a rider. */
  export interface IParams extends Partial<Record<Place, number>> {
    location: IAutoMovieCompilerLocation;

    /** The board's measured mass, kilograms. */
    mass: number;

    /** Which board; drawn from the seed when absent. */
    model?: Model;

    /** The model's id, unique in a scene; `surfboard` when absent. */
    id?: string;
  }
}
