import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { RUNNER_SLED_MODELS } from "../../../internal/sport-implements/RUNNER_SLED_MODELS";
import { RUNNER_SLED_UNITS } from "../../../internal/sport-implements/RUNNER_SLED_UNITS";
import { createRunnerSledArchetype } from "../../../internal/sport-implements/createRunnerSledArchetype";

/** Constructs the recreational runner sled a seated rider rides downhill. */
export namespace AutoMovieArchetypeRunnerSled {
  /**
   * A steel-runner sled: a birch deck on two runners, with a steering bar ahead
   * of the deck where the runners curl up.
   *
   * The sled runs forward along `+Z`, centred on the origin, its runners on the
   * snow at `y = 0`. A rider sits on `deck` facing `+Z`, hips `SEAT` metres
   * ahead of the deck's rear edge; `leftRail` and `rightRail` are the deck's
   * side edges beside those hips, the rider's left (`+X`) and right hand's
   * hold. Length, width, height and mass are Paricon's; the runner, deck and
   * nose proportions are estimates.
   *
   * @param params The sled model and the scene id.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws the model when it is not given; absent, the first model.
   * @returns The model declaration.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createRunnerSledArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `deck`: the deck's top, where the rider sits.
   * - `leftRail`, `rightRail`: the deck's side edges beside the seated hips, the
   *   rider's left (`+X`) and right hand's hold.
   */
  export type Affordance = "deck" | "leftRail" | "rightRail";

  /**
   * The dimensions, all the model's: `length` overall, `width` across the deck,
   * `height` from the snow to the deck's top, metres; `mass`, kilograms.
   */
  export type Dimension = "length" | "width" | "height" | "mass";

  /** Each dimension's unit, which any model's figure for it shares. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RUNNER_SLED_UNITS;

  /**
   * Paricon's Flexible Flyer steel-runner sleds by their length, each 20.5 in
   * wide and 6.5 in tall:
   *
   * - `flexibleFlyer54`: the 54 in sled, 13 lb; the default.
   * - `flexibleFlyer48`: the 48 in sled, 12 lb.
   * - `flexibleFlyer60`: the 60 in sled, 14 lb.
   */
  export type Model = "flexibleFlyer54" | "flexibleFlyer48" | "flexibleFlyer60";

  /**
   * Each sled's assembled figures, the default first: Paricon's items 1054,
   * 1048 and 1060, 54, 48 and 60 in long, each 20.5 in wide and 6.5 in high,
   * weighing 13, 12 and 14 lb (https://www.pariconsleds.com/classic-sleds).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Record<Dimension, number>>>
  > = RUNNER_SLED_MODELS;

  /** The parameters: the sled model and the scene id. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    barDepth: number;
    deckThickness: number;
    inset: number;
    kneeLength: number;
    nose: number;
    runnerWidth: number;
    runnerHeight: number;
    seat: number;
    /** Paricon's sled; drawn from the seed when absent. */
    model?: Model;

    /** The model's id, unique in a scene; `runnerSled` when absent. */
    id?: string;
  }
}
