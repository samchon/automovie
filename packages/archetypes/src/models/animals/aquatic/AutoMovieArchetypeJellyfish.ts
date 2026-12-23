import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { JELLYFISH_REFERENCE } from "../../../internal/jellyfish-geometry/JELLYFISH_REFERENCE";
import { JELLYFISH_UNITS } from "../../../internal/jellyfish-geometry/JELLYFISH_UNITS";
import { createJellyfishArchetype } from "../../../internal/jellyfish-geometry/createJellyfishArchetype";

/** Declares a jellyfish swimming bell first. */
export namespace AutoMovieArchetypeJellyfish {
  /**
   * Declare a jellyfish: a domed bell with eight tentacles from its margin
   * and four short mouth arms under its middle.
   *
   * The origin is the centre of the margin and the bell points to `+Z`, the
   * way a pulse drives it. The bell keeps its resting shape: the motion moves
   * the body by its pulses, while the drawn margin does not close.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeJellyfish.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJellyfish.Affordance,
    AutoMovieArchetypeJellyfish.Dimension
  > {
    return createJellyfishArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `tentacle1` to `tentacle8`: a tentacle's ball joint at the margin, from
   *   `+X` toward `+Y`. It swings and twists without a limit: a tentacle is
   *   soft and has no joint that would stop it.
   */
  export type Affordance = `tentacle${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `bellDiameter`: the bell at its margin.
   * - `bellHeight`: from the margin to the top of the bell.
   * - `bellWall`: the bell's jelly.
   * - `tentacleLength`: a tentacle.
   * - `mass`: the animal without the water in its bell, kilograms.
   */
  export type Dimension =
    | "bellDiameter"
    | "bellHeight"
    | "bellWall"
    | "tentacleLength"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `jellyfish`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    JELLYFISH_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    JELLYFISH_REFERENCE;
}
