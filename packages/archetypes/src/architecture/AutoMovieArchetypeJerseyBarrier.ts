import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { JerseyBarrierRecipe } from "../internal/street-fixtures/JerseyBarrierRecipe";
import * as ObstacleDraw from "../internal/mounted-fixtures/ObstacleDraw";

/** Public operations for Auto Movie Archetype Jersey Barrier. */
export namespace AutoMovieArchetypeJerseyBarrier {
  /**
   * A concrete road barrier with its base, upper face and front edge retained
   * for crossing checks.
   *
   * The documented section fixes the high top and projected footprint. The
   * barrier keeps the three-box approximation of the original sloped section.
   * The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeJerseyBarrier.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeJerseyBarrier.Affordance,
    AutoMovieArchetypeJerseyBarrier.Dimension
  > {
    const {
      builder,
      d,
    }: ObstacleDraw.IObstacle<AutoMovieArchetypeJerseyBarrier.Affordance> =
      ObstacleDraw.begin(
        "jerseyBarrier",
        "concrete barrier",
        "concrete",
        params,
        seed,
      );
    const length: number = d.length!;
    const base: number = d.width!;
    const curb: number = d.curb!;
    const lower: number = d.lowerFace!;
    const upper: number = d.height! - curb - lower;
    const top: number = d.top!;
    const middle: number =
      base -
      (2 * lower) /
        Math.tan(
          JerseyBarrierRecipe.LOWER_FACE * AutoMovieArchetypeUnits.DEGREE,
        );
    const centre: number = base / 2;
    builder.box(
      "curb",
      AutoMovieEngineVector3.create(length, curb, base),
      AutoMovieEngineVector3.create(0, curb / 2, centre),
      {
        color: "#b5b2aa",
      },
    );
    builder.box(
      "lower",
      AutoMovieEngineVector3.create(length, lower, (base + middle) / 2),
      AutoMovieEngineVector3.create(0, curb + lower / 2, centre),
      {
        color: "#b5b2aa",
      },
    );
    builder.box(
      "upper",
      AutoMovieEngineVector3.create(length, upper, top),
      AutoMovieEngineVector3.create(0, curb + lower + upper / 2, centre),
      {
        color: "#b5b2aa",
      },
    );
    ObstacleDraw.ledge(builder, d.height!, length, top, centre);
    return builder.build(d.massPerMetre! * d.length!);
  }

  /**
   * The affordance ids:
   *
   * - `top`: the narrow top face at `height`, centred over the base, an unrotated
   *   surface frame with `+Y` up where a foot steps or a hand rests; it is the
   *   barrier's `length` along `X` and the top's width (`top`) along `Z`.
   * - `edge`: the top's front edge on `+Z`, the side the barrier is approached
   *   from, a ledge the barrier's `length` long with `+Y` up and `+X` along
   *   it.
   */
  export type Affordance = "edge" | "top";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "curb"
    | "height"
    | "length"
    | "lowerFace"
    | "massPerMetre"
    | "top"
    | "width";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }

  /** Lower-face slope above the ground, degrees, per FHWA-RD-89-036 Figure 1. */
  export const LOWER_FACE: number = JerseyBarrierRecipe.LOWER_FACE;
}
