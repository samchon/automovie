import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeFireRingData } from "../internal/outdoor-structures/AutoMovieArchetypeFireRingData";

import { createFireRingArchetype } from "../internal/outdoor-structures/createFireRingArchetype";

/** Companion types, constants and bands of {@link AutoMovieArchetypeFireRing}. */
export namespace AutoMovieArchetypeFireRing {
  /**
   * A campground fire ring: a steel band standing on the ground round a fire.
   *
   * It stands on the ground at the origin, `+Y` up, a ring of the read steel
   * plate's thickness, height and diameter, drawn as `SEGMENTS` flat plates
   * round the circle, a construction detail no act reads. `rim` is the ring's
   * top edge on its `+Z` side, facing up, where a foot rests or a pot is set;
   * `fire` is the ground at its centre, `+Y` up the flame, where a production
   * places the fire. It is steel, and stands on soil, which no measured pair
   * covers, so its body carries no friction.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The fire ring.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeFireRing.IParams,
    seed?: number,
  ): AutoMovieArchetype<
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
  export const SEGMENTS: number = 16;

  /**
   * The affordance ids:
   *
   * - `rim`: the ring's top edge on its `+Z` side, facing up.
   * - `fire`: the ground at the ring's centre, `+Y` up the flame.
   */
  export type Affordance = "rim" | "fire";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `diameter`: the ring's outside.
   * - `height`: its rim above the ground.
   * - `wall`: its steel plate's thickness.
   * - `mass`: kilograms.
   */
  export type Dimension = "diameter" | "height" | "wall" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    diameter: "m",
    height: "m",
    wall: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which ring. */
    kind: Kind;

    /** The model's id, unique in a scene; `fireRing` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    campground: {
      diameter: AutoMovieArchetypeBand.metres(
        30 * AutoMovieArchetypeUnits.INCH,
        30 * AutoMovieArchetypeUnits.INCH,
        `${AutoMovieArchetypeFireRingData.RING}: taking it as the outside is a choice, not a reading, and the rim reads it; the inside reading differs by twice the plate, about 9.5 mm`,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        8 * AutoMovieArchetypeUnits.INCH,
        8 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeFireRingData.RING,
      ),
      wall: AutoMovieArchetypeBand.metres(
        (3 / 16) * AutoMovieArchetypeUnits.INCH,
        (3 / 16) * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeFireRingData.RING,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        42 * AutoMovieArchetypeUnits.POUND,
        42 * AutoMovieArchetypeUnits.POUND,
        AutoMovieArchetypeFireRingData.RING,
      ),
    },
  };
}
