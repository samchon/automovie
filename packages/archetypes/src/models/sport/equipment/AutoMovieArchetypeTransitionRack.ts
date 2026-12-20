import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { TRANSITION_RACK_UNITS } from "../../../internal/sport-implements/TRANSITION_RACK_UNITS";
import { createTransitionRackArchetype } from "../../../internal/sport-implements/createTransitionRackArchetype";

/** Constructs the transition rack archetype from its recipe. */
export namespace AutoMovieArchetypeTransitionRack {
  /**
   * One bay of a triathlon transition rack: a horizontal bar on two A-frame
   * ends. Its origin is on the ground at the middle of the bay, the bar runs
   * along X and the bicycles stand along +Z and -Z of it. A bicycle racks by
   * its saddle nose on the bar's top (`bar`), the arrangement World Triathlon
   * allows where the race racks by the saddle. The bar's height is authored so
   * the saddle rests on it with both wheels on the ground.
   *
   * @param params Scene identity and dimensions within their bands.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws free dimensions within their bands.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTransitionRack.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTransitionRack.Affordance,
    AutoMovieArchetypeTransitionRack.Dimension
  > {
    return createTransitionRackArchetype(params, seed);
  }

  /* The transition rack's dimensions and bar contact. */
  /**
   * The affordance id `bar`: the bar's top, `height` above the ground at the
   * bay's middle, where a racked bicycle's saddle nose rests. Its frame is
   * unrotated, `+Y` up, and the surface runs the bay's `length` along `X` and
   * the bar's diameter (`BAR`) along `Z`.
   */
  export type Affordance = "bar";

  /** The bay's length, the bar top's height and the frame's mass. */
  export type Dimension = "length" | "height" | "mass";

  /** Scene identity and dimensions fixed within their bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    length: number;
    height: number;
    barDiameter: number;
    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TRANSITION_RACK_UNITS;

  /** Staged bands. */
}
