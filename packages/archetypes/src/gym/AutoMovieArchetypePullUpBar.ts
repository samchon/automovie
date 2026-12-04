import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypePullUpBarData } from "../internal/suspended-apparatus/AutoMovieArchetypePullUpBarData";

/** Constructs the pull up bar archetype from its recipe. */
export namespace AutoMovieArchetypePullUpBar {
  /**
   * A bar to hang from: a gym's pull-up bar or gymnastics' horizontal bar, a
   * round bar level between two uprights.
   *
   * It stands on the floor with the middle of its footprint at the origin, the
   * bar along `X`. `bar` is the bar's middle, on its axis, with `+Y` up: hands
   * take it from below at any place along its length.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The bar.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypePullUpBar.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypePullUpBar.Affordance,
    AutoMovieArchetypePullUpBar.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePullUpBar.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypePullUpBar.Dimension>(
        "pullUpBar",
        AutoMovieArchetypePullUpBar.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypePullUpBar.Kind = params.kind;
    const d: Partial<Record<AutoMovieArchetypePullUpBar.Dimension, number>> =
      draw.dimensions(
        AutoMovieArchetypePullUpBar.BANDS[kind],
        AutoMovieArchetypePullUpBar.BANDS,
      );
    const half: number = d.length! / 2;
    const height: number = d.height!;
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypePullUpBar.Affordance,
      AutoMovieArchetypePullUpBar.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "steel",
      id: params.id,
      name: kind === "gym" ? "pull-up bar" : "horizontal bar",
      draw,
    });
    builder.rod(
      "bar",
      d.diameter! / 2,
      AutoMovieEngineVector3.create(-half, height, 0),
      AutoMovieEngineVector3.create(half, height, 0),
      { color: "#b8bcc2" },
    );
    for (const side of [1, -1] as const)
      builder.rod(
        side === 1 ? "upright-left" : "upright-right",
        AutoMovieArchetypePullUpBar.UPRIGHT,
        AutoMovieEngineVector3.create(
          side * (half + AutoMovieArchetypePullUpBar.UPRIGHT),
          0,
          0,
        ),
        AutoMovieEngineVector3.create(
          side * (half + AutoMovieArchetypePullUpBar.UPRIGHT),
          height,
          0,
        ),
        { color: "#5a5f66" },
      );
    builder.affordance({
      id: "bar",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, 0),
      ),
      extent: null,
      length: d.length!,
      aperture: d.diameter!,
    });
    return builder.build(d.mass!);
  }

  /**
   * The kinds of bar:
   *
   * - `gym`: a gym's pull-up bar.
   * - `horizontalBar`: gymnastics' horizontal bar.
   */
  export type Kind = "gym" | "horizontalBar";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["gym", "horizontalBar"];

  /** An upright's radius, metres. An estimate, not read at a source. */
  export const UPRIGHT: number = 0.03;

  /**
   * The affordance ids: `bar`, the bar's middle on its axis, `+Y` up, hung from
   * below.
   */
  export type Affordance = "bar";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bar's axis above the floor.
   * - `length`: the bar's, between its uprights.
   * - `diameter`: the bar's thickness.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "length" | "diameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    length: "m",
    diameter: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which bar. */
    kind: Kind;

    /** The model's id, unique in a scene; `pullUpBar` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    gym: {
      height: AutoMovieArchetypeBand.metres(
        2.0,
        2.4,
        "an estimate: above a standing adult's reach, under a room's ceiling; no maker's sheet was read",
        true,
      ),
      length: AutoMovieArchetypeBand.metres(
        1.0,
        1.3,
        "an estimate: a power rack's width; no maker's sheet was read",
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.028,
        0.034,
        "an estimate: from a competition bar's 28 mm to a thick rack bar; no maker's sheet was read",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        15,
        40,
        "an estimate; no maker's sheet was read",
        true,
      ),
    },
    horizontalBar: {
      height: AutoMovieArchetypeBand.metres(
        2.8,
        2.8,
        AutoMovieArchetypePullUpBarData.FIG,
      ),
      length: AutoMovieArchetypeBand.metres(
        2.4,
        2.4,
        AutoMovieArchetypePullUpBarData.FIG,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.028,
        0.028,
        AutoMovieArchetypePullUpBarData.FIG,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        40,
        80,
        "an estimate; the norm states no mass",
        true,
      ),
    },
  };
}
