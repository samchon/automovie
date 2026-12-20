import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { ROUNDABOUT_UNITS } from "../../../internal/mounted-fixtures/ROUNDABOUT_UNITS";
import { declareRoundabout } from "../../../internal/mounted-fixtures/declareRoundabout";
import { declareRoundaboutDisc } from "../../../internal/mounted-fixtures/declareRoundaboutDisc";

/** Constructs the roundabout archetype from its recipe. */
export namespace AutoMovieArchetypeRoundabout {
  /**
   * A playground roundabout's base: the spindle the disc turns on, whose axis
   * is `+y` through the origin, with the ground at `y = 0`.
   *
   * The rotating disc with its grab bars is a separate rigid model,
   * `AutoMovieArchetypeRoundabout.disc`, whose origin is on the spindle at
   * ground level, so a rotation of its frame about `+y` turns it.
   *
   * @param params Fixed dimensions.
   * @returns The fixed assembly declaration.
   */
  export function create(
    params: AutoMovieArchetypeRoundabout.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRoundabout.Affordance,
    AutoMovieArchetypeRoundabout.Dimension
  > {
    return declareRoundabout(params);
  }

  /* The roundabout's dimensions and its rotating disc. */
  /**
   * The base's affordance id `ground`: the ground round the spindle, an
   * unrotated surface frame at the origin with `+Y` up, a square the disc's
   * diameter plus both apron widths on a side, where riders stand, step on and push off.
   */
  export type Affordance = "ground";

  /** Disc radius and platform height in metres, and base mass in kilograms. */
  export type Dimension = "radius" | "height" | "mass";

  /**
   * The disc's affordance ids, in the disc's own frame, which turns about `+Y`:
   *
   * - `platform`: the disc's top at its centre, `height` above the ground, an
   *   unrotated surface frame the disc's diameter across, where riders stand or
   *   sit.
   * - `bar0` to `bar3`: the four grab bars, bar `k` at `k` quarter turns from
   *   `+Z` toward `+X`, inboard of the rim. Each grip follows its post and ends at its top.
   */
  export type DiscAffordance = "platform" | "bar0" | "bar1" | "bar2" | "bar3";

  /** The disc's radius and height in metres and mass in kilograms. */
  export type DiscDimension = "radius" | "height" | "mass";

  /** Installed and moving parts, in metres and kilograms. */
  export interface IParams extends Readonly<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** The scene's model identifier, `roundabout` when omitted. */
    id?: string;
    /** Maximum platform height specified for this installation. */
    maximumHeight: number;
    discMass: number;
    spindleRadius: number;
    deck: number;
    inboard: number;
    barHeight: number;
    barDiameter: number;
    gripLength: number;
    apron: number;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = ROUNDABOUT_UNITS;


  /**
   * The disc with its four grab bars as one rigid model whose origin is on the
   * spindle at ground level: the platform's top at the roundabout's height, bar
   * `k` at the angle `k` quarter turns from `+z` toward `+x`, just inboard of
   * the rim.
   *
   * @param roundabout The roundabout whose disc this is.
   * @returns The disc model.
   */
  export function disc(
    roundabout: IParams,
  ): IAutoMovieModelDeclaration<DiscAffordance, DiscDimension> {
    return declareRoundaboutDisc(roundabout);
  }
}
