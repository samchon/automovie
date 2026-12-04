import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { FoodPortionRecipe } from "../internal/tableware-geometry/FoodPortionRecipe";

/** Public operations for Auto Movie Archetype Food Portion. */
export namespace AutoMovieArchetypeFoodPortion {
  /**
   * A plated portion of food: a steak cut at the table, a bite-sized piece of
   * it, or a morsel taken with chopsticks or a serving spoon.
   *
   * The portion is a slab standing on its underside at the origin, its width
   * along `X`. `top` is its upper face, the surface a knife saws and a fork's
   * tines pin, facing `+Y`; `base` is the underside, the socket set on a plate;
   * `pick` is the centre of its upper face, where a fork's tines or chopstick
   * tips take it.
   *
   * @param params The kind and the optional scene id.
   * @returns The portion and its contacts, metres.
   * @throws {AutoMovieArchetypeRefusal} For a kind outside the set.
   */
  export function create(
    params: AutoMovieArchetypeFoodPortion.IParams,
  ): AutoMovieArchetype<
    AutoMovieArchetypeFoodPortion.Affordance,
    AutoMovieArchetypeFoodPortion.Dimension
  > {
    const kind: AutoMovieArchetypeFoodPortion.Kind = params.kind;
    const size: AutoMovieArchetypeFoodPortion.ISize = SIZES[kind];
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeFoodPortion.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "foodPortion",
        { width: "m", height: "m", mass: "kg" },
        undefined,
      );
    draw.derive("width", size.width);
    draw.derive("height", size.height);
    draw.derive("mass", size.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeFoodPortion.Affordance,
      AutoMovieArchetypeFoodPortion.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? kind,
      name: kind,
      material: "foam",
      draw,
    });
    builder.box(
      "portion",
      AutoMovieEngineVector3.create(size.width, size.height, size.depth),
      AutoMovieEngineVector3.create(0, size.height / 2, 0),
      { color: kind === "morsel" ? "#e8d9b0" : "#7a3b2a" },
    );
    builder.affordance({
      id: "top",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, size.height, 0),
      ),
      extent: null,
      width: size.width,
      depth: size.depth,
    });
    builder.affordance({
      id: "base",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "pick",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, size.height, 0),
      ),
      extent: null,
    });
    return builder.build(size.mass);
  }

  /**
   * The kinds:
   *
   * - `steak`: a whole steak cut at the table.
   * - `piece`: a bite-sized piece cut from it.
   * - `morsel`: a morsel taken with chopsticks or a serving spoon.
   */
  export type Kind = "steak" | "piece" | "morsel";

  /** Every kind. */
  export const KINDS: readonly Kind[] = FoodPortionRecipe.KINDS;

  /**
   * The affordance ids. The portion is a slab standing on its underside at the
   * origin, its width along `X`, and each frame is unrotated with `+Y` up:
   *
   * - `top`: the upper face at the portion's height, the surface a knife saws and
   *   a fork's tines pin, its width along `X` by its depth along `Z`.
   * - `base`: the underside at the origin, the socket set down on a plate.
   * - `pick`: the centre of the upper face, a socket where a fork's tines or
   *   chopstick tips take the portion.
   */
  export type Affordance = "top" | "base" | "pick";

  /** The width, the height and the mass. */
  export type Dimension = "width" | "height" | "mass";

  /** The kind and the scene id. */
  export interface IParams {
    /** Which portion. */
    kind: Kind;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** A portion's size, metres and kilograms. */
  export interface ISize {
    /** The portion's width along `X`, metres. */
    width: number;

    /** The portion's height along `Y`, metres. */
    height: number;

    /** The portion's depth along `Z`, metres. */
    depth: number;

    /** The portion's mass, kilograms. */
    mass: number;
  }
}

/*
 * Each portion's size, metres and kilograms. No source is read: every figure is
 * a provisional construction estimate of a plated portion, a bite-sized piece
 * cut from it, and a morsel taken with chopsticks.
 */
const SIZES: Readonly<
  Record<
    AutoMovieArchetypeFoodPortion.Kind,
    AutoMovieArchetypeFoodPortion.ISize
  >
> = {
  steak: { width: 0.12, height: 0.02, depth: 0.08, mass: 0.2 },
  piece: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.012 },
  morsel: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.01 },
};
