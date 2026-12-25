import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { VESSEL_MODELS } from "../../../internal/container-geometry/VESSEL_MODELS";
import { createDishArchetype } from "../../../internal/container-geometry/createDishArchetype";
import { type AutoMovieArchetypeVessel } from "../container/AutoMovieArchetypeVessel";

/** Constructs a notched glass ashtray with a supported inner floor. */
export namespace AutoMovieArchetypeAshtray {
  /**
   * Build an open glass ashtray resting at model Y zero.
   *
   * The `edge` and supported `inside` face `+Y`. The `body` pinches across floor
   * thickness from below, toward `-Y`. A cigarette lies in a notch of the rim.
   *
   * @param params Optional scene ID, a complete glass ashtray model or a
   *   specimen's own sizes, and build. The default ID is `ashtray`.
   * @param seed Numeric seed for an omitted model. Without it an omitted model
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeAshtray.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAshtray.Affordance,
    AutoMovieArchetypeAshtray.Dimension
  > {
    return createDishArchetype("ashtray", params, seed);
  }

  /** Recorded glass ashtray labels `nachtmann` and `harris`. */
  export type Model = keyof typeof VESSEL_MODELS.ashtray;

  /**
   * Recorded outside span and rim height in metres, and model mass in
   * kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /**
   * Upward `edge` and supported `inside`, the downward precision `body` grip and
   * the bottoms of the rim's notches from `rest-0`, whose `+X` leads outward.
   */
  export type Affordance = "body" | "inside" | "edge" | `rest-${number}`;

  /** Optional scene ID, a glass model or a specimen's sizes, and build. */
  export interface IParams extends Omit<
    AutoMovieArchetypeVessel.IKindParams<"ashtray">,
    "kind" | "model" | "lid"
  > {
    /** Selects `nachtmann` or `harris`. A published one needs it without a seed. */
    model?: Model;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(VESSEL_MODELS.ashtray),
  } as const;
}
