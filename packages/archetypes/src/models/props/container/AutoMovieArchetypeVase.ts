import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createVaseArchetype } from "../../../internal/container-geometry/createVaseArchetype";
import type { AutoMovieArchetypeVessel } from "./AutoMovieArchetypeVessel";

/** Constructs an upright glass vase with a body grasp and supported interior. */
export namespace AutoMovieArchetypeVase {
  /**
   * Build an open glass vase with its bottom at model Y zero.
   *
   * The round `body` grip faces `-X` at half height. Both opening `edge` and the
   * supported inside floor point toward `+Y`.
   *
   * @param params Optional scene ID and finite outside span and height in
   *   metres or mass in kilograms. The ID defaults to `vase`.
   * @param seed Numeric seed for omitted values. Without it an omitted value is
   *   reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeVase.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVase.Affordance,
    AutoMovieArchetypeVase.Dimension
  > {
    return createVaseArchetype(params, seed);
  }
  /**
   * Outside width and rim height in metres, and recorded packed mass in
   * kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /** Upward `edge` and floor `inside`, plus a lateral mid-body `body` grasp. */
  export type Affordance = "body" | "inside" | "edge";

  /** Optional scene ID, outside sizes, mass and build. */
  export type IParams = Omit<
    AutoMovieArchetypeVessel.IKindParams<"vase">,
    "kind" | "model" | "lid"
  >;
}
