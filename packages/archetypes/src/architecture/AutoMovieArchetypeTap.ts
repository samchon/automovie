import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeTapData } from "../internal/plumbing-fixtures/AutoMovieArchetypeTapData";

import { createTapArchetype } from "../internal/plumbing-fixtures/createTapArchetype";

/** Constructs the tap archetype from its recipe. */
export namespace AutoMovieArchetypeTap {
  /**
   * A single-lever mixer tap of a sink or a basin.
   *
   * It stands on the counter at the origin, its body rising along `+Y` and its
   * spout reaching out along `+Z` over the basin, toward whoever uses it.
   * `lever` is the lever's hub on the body's top, a knob turned about its
   * upright axis, `+Y` up toward the hand that comes from above; `spout` the
   * spout's mouth, facing down, where the water comes out and a hand or a glass
   * is held under.
   *
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The tap.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeTap.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeTap.Affordance,
    AutoMovieArchetypeTap.Dimension
  > {
    return createTapArchetype(params, seed);
  }

  /** The spout's diameter, metres: an estimate. */
  export const SPOUT: number = 0.02;

  /** The lever's turn from cold to hot, degrees: an estimate. */
  export const TURN: number = 90;

  /**
   * The affordance ids:
   *
   * - `lever`: the lever's hub, a knob turned about `+Y`.
   * - `spout`: the spout's mouth, facing down.
   */
  export type Affordance = "lever" | "spout";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the body's top above the counter.
   * - `diameter`: the body's.
   * - `reach`: the spout's mouth out from the body's axis.
   * - `outlet`: the spout's mouth above the counter.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "diameter" | "reach" | "outlet" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    diameter: "m",
    reach: "m",
    outlet: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `tap` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    height: AutoMovieArchetypeBand.metres(
      0.146,
      0.169,
      AutoMovieArchetypeTapData.GROHE,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.035,
      0.05,
      `the body's diameter: ${AutoMovieArchetypeTapData.UNREAD}`,
      true,
    ),
    reach: AutoMovieArchetypeBand.metres(
      0.106,
      0.109,
      AutoMovieArchetypeTapData.GROHE,
    ),
    outlet: AutoMovieArchetypeBand.metres(
      0.056,
      0.095,
      AutoMovieArchetypeTapData.GROHE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.8,
      2,
      `the weight: ${AutoMovieArchetypeTapData.UNREAD}`,
      true,
    ),
  };
}
