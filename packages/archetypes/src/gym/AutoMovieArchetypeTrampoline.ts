import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeTrampolineData } from "../internal/balance-apparatus/AutoMovieArchetypeTrampolineData";

import { createTrampolineArchetype } from "../internal/training-apparatus/createTrampolineArchetype";

/** Constructs the trampoline archetype from its recipe. */
export namespace AutoMovieArchetypeTrampoline {
  /**
   * A trampoline: a sprung bed laced inside a frame on legs.
   *
   * It stands on the floor with the middle of the bed over the origin, the bed's
   * length along `Z`. `bed` is the bed's middle at rest, `+Y` up: a jumper
   * bounces anywhere on it, the bed giving under load by the jumping law's
   * force-deflection relation.
   *
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The trampoline.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeTrampoline.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeTrampoline.Affordance,
    AutoMovieArchetypeTrampoline.Dimension
  > {
    return createTrampolineArchetype(params, seed);
  }

  /** The bed's drawn thickness, metres. */
  export const BED: number = 0.01;

  /**
   * The frame's margin around the bed, where the springs run, metres (the
   * norm's frame less its bed, halved).
   */
  export const MARGIN: number = 0.385;

  /** A rail's and a leg's radius, metres. An estimate. */
  export const RAIL: number = 0.035;

  /** The affordance ids: `bed`, the bed's middle at rest, `+Y` up. */
  export type Affordance = "bed";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bed above the floor.
   * - `width`: the bed's, across.
   * - `length`: the bed's, along.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "width" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    width: "m",
    length: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `trampoline` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    height: AutoMovieArchetypeBand.metres(
      0.6,
      1.155,
      `${AutoMovieArchetypeTrampolineData.FIG}; a backyard bed stands lower (an estimate)`,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      2.14,
      2.14,
      AutoMovieArchetypeTrampolineData.FIG,
    ),
    length: AutoMovieArchetypeBand.metres(
      4.28,
      4.28,
      AutoMovieArchetypeTrampolineData.FIG,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      80,
      150,
      "an estimate; the norm states no mass",
      true,
    ),
  };
}
