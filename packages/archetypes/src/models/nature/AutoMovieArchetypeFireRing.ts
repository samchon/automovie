import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FIRE_RING_BANDS } from "../../internal/outdoor-structures/FIRE_RING_BANDS";
import { FIRE_RING_SEGMENTS } from "../../internal/outdoor-structures/FIRE_RING_SEGMENTS";
import { FIRE_RING_UNITS } from "../../internal/outdoor-structures/FIRE_RING_UNITS";
import { createFireRingArchetype } from "../../internal/outdoor-structures/createFireRingArchetype";

/** Companion types, constants and bands of {@link AutoMovieArchetypeFireRing}. */
export namespace AutoMovieArchetypeFireRing {
  /**
   * A campground fire ring: a steel band standing on the ground round a fire.
   *
   * @param params Source location, kind and any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The fire ring model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFireRing.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFireRing.Affordance,
    AutoMovieArchetypeFireRing.Dimension
  > {
    return createFireRingArchetype(params, seed);
  }

  /** The kinds: `campground`, a 30 in campground fire ring. */
  export type Kind = "campground";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["campground"];

  /** The plates the circle is drawn with: a construction detail no act reads. */
  export const SEGMENTS: number = FIRE_RING_SEGMENTS;

  /**
   * The affordance ids: `rim` on the top edge on `+Z`, and `fire` at the
   * ring's centre.
   */
  export type Affordance = "rim" | "fire";

  /**
   * The free dimensions, metres unless stated: `diameter`, `height`, `wall`
   * and `mass` (kg).
   */
  export type Dimension = "diameter" | "height" | "wall" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FIRE_RING_UNITS;

  /** Source location, kind and any free dimension fixed inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Which ring. */
    kind: Kind;

    /** The model's id, unique in a scene; `fireRing` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieModelBand>>>
  > = FIRE_RING_BANDS;
}
