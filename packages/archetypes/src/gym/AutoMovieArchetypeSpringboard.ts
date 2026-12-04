import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSpringboardData } from "../internal/balance-apparatus/AutoMovieArchetypeSpringboardData";

/** Constructs the springboard archetype from its recipe. */
export namespace AutoMovieArchetypeSpringboard {
  /**
   * A vault's springboard: a board the gymnast lands on with both feet out of
   * the run-up hurdle and takes off from toward the vaulting table.
   *
   * The run goes along `+Z`; the board lies centred on the origin along `Z`.
   * `surface` is its top, `+Y` up, drawn level at the board's height (a first
   * pass: the real board rises toward its front edge).
   *
   * @param params Any figure the author fixes.
   * @param seed The seed that draws each figure left free inside its band;
   *   absent, the middle of each band.
   * @returns The springboard.
   * @throws {AutoMovieArchetypeRefusal} For a fixed figure outside its band.
   */
  export function create(
    params: AutoMovieArchetypeSpringboard.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSpringboard.Affordance,
    AutoMovieArchetypeSpringboard.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSpringboard.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSpringboard.Dimension>(
        "springboard",
        AutoMovieArchetypeSpringboard.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeSpringboard.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeSpringboard.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeSpringboard.Affordance,
      AutoMovieArchetypeSpringboard.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "wood",
      id: params.id,
      name: "springboard",
      draw,
    });
    builder.box(
      "board",
      AutoMovieEngineVector3.create(d.width, d.height, d.length),
      AutoMovieEngineVector3.create(0, d.height / 2, 0),
      { color: "#c9b48a" },
    );
    builder.affordance({
      id: "surface",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.height, 0),
      ),
      extent: null,
      width: d.width,
      depth: d.length,
    });
    return builder.build(d.mass);
  }

  /** The affordance ids: `surface`, the board's top. */
  export type Affordance = "surface";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: along `Z`, the run's direction.
   * - `width`: along `X`.
   * - `height`: the top above the floor.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "width" | "height" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    width: "m",
    height: "m",
    mass: "kg",
  };

  /** The parameters: any figure fixed inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `springboard` when absent. */
    id?: string;
  }

  /** The band of each figure. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      1.2,
      1.2,
      AutoMovieArchetypeSpringboardData.FIG,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.6,
      0.6,
      AutoMovieArchetypeSpringboardData.FIG,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.2,
      0.2,
      AutoMovieArchetypeSpringboardData.FIG,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      15,
      25,
      "an estimate of a wooden board with springs",
      true,
    ),
  };
}
