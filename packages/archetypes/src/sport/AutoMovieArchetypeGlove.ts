import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { GloveRecipe } from "../internal/wearable-geometry/GloveRecipe";

/** Public operations for Auto Movie Archetype Glove. */
export namespace AutoMovieArchetypeGlove {
  /**
   * The kinds of baseball glove:
   *
   * - `fielder`: a fielder's glove.
   * - `catcher`: a catcher's mitt.
   */
  export type Kind = "fielder" | "catcher";

  /**
   * The affordance ids:
   *
   * - `hand`: the wrist opening, its `+Y` out of it toward `-Z`.
   * - `pocket`: the catching face, facing up, a half of the width and a third of
   *   the length.
   */
  export type Affordance = "hand" | "pocket";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the wrist's end to the fingers' tips.
   * - `width`: across the palm.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "width" | "mass";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which glove. */
    kind: Kind;

    /** The model's id, unique in a scene; `glove` when absent. */
    id?: string;
  }

  /**
   * A baseball glove: a fielder's glove or a catcher's mitt.
   *
   * It lies on its back on the floor, the pocket up, the fingers toward `+Z`
   * and the wrist opening toward `-Z`, its centre over the origin. `hand` is
   * the wrist opening the hand slides into, its `+Y` out of the opening;
   * `pocket` the catching face a ball comes to, facing up. A glove is worn on
   * the hand (`IHumanProp.worn`), so a catch reads the pocket where the hand
   * carries it.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The glove.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeGlove.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeGlove.Affordance,
    AutoMovieArchetypeGlove.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGlove.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGlove.Dimension>(
        "glove",
        GloveRecipe.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeGlove.Kind = params.kind;
    const d: Record<AutoMovieArchetypeGlove.Dimension, number> =
      draw.dimensions(GloveRecipe.BANDS[kind]);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeGlove.Affordance,
      AutoMovieArchetypeGlove.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "leather",
      id: params.id,
      name: kind === "fielder" ? "fielder's glove" : "catcher's mitt",
      draw,
    });
    const thick: number = GloveRecipe.THICKNESS[kind];
    builder.box(
      "glove",
      AutoMovieEngineVector3.create(d.width, thick, d.length),
      AutoMovieEngineVector3.create(0, thick / 2, 0),
      { color: "#8b4513" },
    );
    builder.affordance({
      id: "hand",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, thick / 2, -d.length / 2),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "pocket",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, thick, 0),
      ),
      extent: null,
      width: d.width / 2,
      depth: d.length / 3,
    });
    return builder.build(d.mass);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = GloveRecipe.KINDS;

  /** The glove's thickness lying on its back, metres, by kind: estimates. */
  export const THICKNESS: Readonly<Record<Kind, number>> =
    GloveRecipe.THICKNESS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = GloveRecipe.UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = GloveRecipe.BANDS;
}
