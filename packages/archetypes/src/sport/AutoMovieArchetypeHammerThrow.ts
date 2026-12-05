import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

import { HAMMER_THROW_RULE_SOURCE } from "../internal/sport-implements/HAMMER_THROW_RULE_SOURCE";
import { createHammerThrowArchetype } from "../internal/sport-implements/createHammerThrowArchetype";

/** Canonical producer and authoring contract for Hammer Throw. */
export namespace AutoMovieArchetypeHammerThrow {
  /**
   * The categories:
   *
   * - `men`: the men's hammer, at most 1215 mm long and 7.26 kg.
   * - `women`: the women's hammer, at most 1195 mm long and 4 kg.
   */
  export type Kind = "men" | "women";

  /**
   * The affordance ids:
   *
   * - `handle`: the handle, a bar along `X` taken from above.
   * - `head`: the head's centre, its `+Y` along the wire away from the handle.
   */
  export type Affordance = "handle" | "head";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the head's bottom to the handle's inside.
   * - `diameter`: the head's.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "mass";

  /**
   * The parameters: the category, and any free dimension fixed to a value
   * inside its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which category. */
    kind: Kind;

    /** The model's id, unique in a scene; `hammerThrow` when absent. */
    id?: string;
  }

  /** Every category, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["men", "women"];

  /** The wire's diameter, metres: the rule's at least 3 mm, an estimate. */
  export const WIRE: number = 0.003;

  /** The handle's diameter, metres: an estimate. */
  export const HANDLE: number = 0.012;

  /** The handle's width across the hands, metres: an estimate. */
  export const HANDLE_WIDTH: number = 0.11;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    diameter: "m",
    mass: "kg",
  };

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    men: {
      length: AutoMovieArchetypeBand.of("m", 1.215, 1.215, `${HAMMER_THROW_RULE_SOURCE}: the men's at most 1215 mm measured from the inside of the handle, the limit the model takes`),
      diameter: AutoMovieArchetypeBand.of("m", 0.11, 0.13, `${HAMMER_THROW_RULE_SOURCE}: the men's head 110 to 130 mm across`),
      mass: AutoMovieArchetypeBand.of("kg", 7.26, 7.26, `${HAMMER_THROW_RULE_SOURCE}: the men's at least 7.26 kg for admission, the minimum the model takes`),
    },
    women: {
      length: AutoMovieArchetypeBand.of("m", 1.195, 1.195, `${HAMMER_THROW_RULE_SOURCE}: the women's at most 1195 mm measured from the inside of the handle, the limit the model takes`),
      diameter: AutoMovieArchetypeBand.of("m", 0.095, 0.11, `${HAMMER_THROW_RULE_SOURCE}: the women's head 95 to 110 mm across`),
      mass: AutoMovieArchetypeBand.of("kg", 4, 4, `${HAMMER_THROW_RULE_SOURCE}: the women's at least 4 kg for admission, the minimum the model takes`),
    },
  };

  /**
   * A competition hammer of the hammer throw, the men's or the women's: a metal
   * head on a steel wire with a two-hand handle.
   *
   * It stands on its head with the wire straight up along `+Y`, the handle
   * level along `X` at the top. `handle` is the loop both hands close on;
   * `head` the ball's centre, its `+Y` out along the wire's line away from the
   * handle, the end a swing whirls.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Draws within each free dimension's band. Omit for midpoints.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeHammerThrow.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeHammerThrow.Affordance,
    AutoMovieArchetypeHammerThrow.Dimension
  > {
    return createHammerThrowArchetype(params, seed);
  }
}
