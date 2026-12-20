import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { INSECT_BANDS } from "../../../internal/insect-geometry/INSECT_BANDS";
import { INSECT_UNITS } from "../../../internal/insect-geometry/INSECT_UNITS";
import { createInsect } from "../../../internal/insect-geometry/createInsect";

/** Constructs a honey bee that the flock law's swarm carries. */
export namespace AutoMovieArchetypeInsect {
  /**
   * A worker honey bee (Apis mellifera) standing on its six legs, head toward
   * `+Z`, the floor at `Y = 0` under its thorax, its wings spread level at
   * mid-stroke.
   *
   * The body is a head and thorax ball and an eight-sided abdomen tapering to
   * the sting, over the drawn length. Each side's forewing and hindwing, which
   * hook together in flight, ride one hinge at the wing's root about the
   * vertical: positive travel sweeps the wings back, to 90 degrees folded over
   * the abdomen, and negative travel sweeps them forward to the stroke's front
   * end, 45 degrees.
   *
   * @param params Source location, optional model id and fixed dimensions.
   * @param seed Draws unfixed banded dimensions.
   * @returns The honey bee model declaration.
   */
  export function create(
    params: AutoMovieArchetypeInsect.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInsect.Affordance,
    AutoMovieArchetypeInsect.Dimension
  > {
    return createInsect(params, seed);
  }

  /**
   * Each side's wing hinge at the forewing's root, its `+Y` up on the left
   * and down on the right so that positive travel sweeps either wing back,
   * carrying that side's forewing and hindwing.
   */
  export type Affordance = "leftWing" | "rightWing";

  /** Head to sting, metres, and the mass, kilograms. */
  export type Dimension = "length" | "mass";

  /** Source location, optional model id and fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to insect. */
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSECT_UNITS;

  /** The worker honey bee's bands, with their sources. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    INSECT_BANDS;
}
