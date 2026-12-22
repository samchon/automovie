import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { HARP_REFERENCE } from "../../internal/harp/HARP_REFERENCE";
import { HARP_UNITS } from "../../internal/harp/HARP_UNITS";
import { createHarpArchetype } from "../../internal/harp/createHarpArchetype";

/** Declares a floor harp of twenty-two strings. */
export namespace AutoMovieArchetypeHarp {
  /**
   * Declare a small floor harp: a sound box leaning back toward the player, a
   * pillar in front, a neck between them and twenty-two strings tuned to the
   * white keys from C3 to C6.
   *
   * The origin lies on the floor under the sound box's top. The player sits
   * on the `-Z` side with the box against a shoulder, and the pillar stands
   * at `+Z`. The longest string is nearest the pillar. Strings neither bend
   * nor sound here.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHarp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHarp.Affordance,
    AutoMovieArchetypeHarp.Dimension
  > {
    return createHarpArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `string48` to `string84`: the strings by the MIDI number of their open
   *   pitch, white keys only.
   * - `shoulder`: the box's upper end, which leans on the player.
   */
  export type Affordance = `string${number}` | "shoulder";

  /**
   * The measurements, metres except where stated:
   *
   * - `height`: the pillar's top above the floor.
   * - `depth`: from the pillar to the sound box's top.
   * - `shoulderHeight`: the sound box's top above the floor.
   * - `neckRise`: the neck above the sound box where they meet.
   * - `footHeight`: the foot under the pillar and sound box.
   * - `boxWidth`: the sound box across.
   * - `boxThickness`: the sound box square to its board.
   * - `pillarDiameter`: the pillar.
   * - `neckWidth`: the neck's square section.
   * - `stringDiameter`: a string.
   * - `mass`: the whole harp, kilograms.
   */
  export type Dimension =
    | "height"
    | "depth"
    | "shoulderHeight"
    | "neckRise"
    | "footHeight"
    | "boxWidth"
    | "boxThickness"
    | "pillarDiameter"
    | "neckWidth"
    | "stringDiameter"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `harp`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HARP_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    HARP_REFERENCE;
}
