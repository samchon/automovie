import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

import { createRunnerSledArchetype } from "../internal/sport-implements/createRunnerSledArchetype";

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
   * @param seed Draws the model when it is not given; absent, the first model.
   * @returns The sled at rest.
   * @throws {AutoMovieArchetypeRefusal} For a model Paricon does not list.
   */
  export function create(
    params: IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<Affordance, Dimension> {
    return createRunnerSledArchetype(params, seed);
  }

  /**
   * How far ahead of the deck's rear edge a seated rider's hips sit, metres: an
   * estimate that leaves the shortest model's deck ahead for the legs.
   */
  export const SEAT: number = 0.2;

  /** The runners' curled nose beyond the deck's front edge, metres: an estimate. */
  export const NOSE: number = 0.18;

  /** The deck's thickness, metres: an estimate. */
  export const DECK: number = 0.02;

  /** A runner's width, metres: an estimate. */
  export const RUNNER: number = 0.012;

  /** A runner's height above the snow, metres: an estimate. */
  export const RUNNER_HEIGHT: number = 0.025;

  /** Each runner's inset from the deck's side edge, metres: an estimate. */
  export const INSET: number = 0.05;

  /** A knee brace's length along the runner, metres: an estimate. */
  export const KNEE: number = 0.03;

  /** The steering bar's depth along the sled, metres: an estimate. */
  export const BAR: number = 0.05;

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
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    width: "m",
    height: "m",
    mass: "kg",
  };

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
  > = {
    flexibleFlyer54: {
      length: 54 * AutoMovieArchetypeUnits.INCH,
      width: 20.5 * AutoMovieArchetypeUnits.INCH,
      height: 6.5 * AutoMovieArchetypeUnits.INCH,
      mass: 13 * AutoMovieArchetypeUnits.POUND,
    },
    flexibleFlyer48: {
      length: 48 * AutoMovieArchetypeUnits.INCH,
      width: 20.5 * AutoMovieArchetypeUnits.INCH,
      height: 6.5 * AutoMovieArchetypeUnits.INCH,
      mass: 12 * AutoMovieArchetypeUnits.POUND,
    },
    flexibleFlyer60: {
      length: 60 * AutoMovieArchetypeUnits.INCH,
      width: 20.5 * AutoMovieArchetypeUnits.INCH,
      height: 6.5 * AutoMovieArchetypeUnits.INCH,
      mass: 14 * AutoMovieArchetypeUnits.POUND,
    },
  };

  /** The parameters: the sled model and the scene id. */
  export interface IParams {
    /** Paricon's sled; drawn from the seed when absent. */
    model?: Model;

    /** The model's id, unique in a scene; `runnerSled` when absent. */
    id?: string;
  }
}
