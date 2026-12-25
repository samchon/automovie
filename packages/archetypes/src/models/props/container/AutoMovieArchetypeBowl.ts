import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { VESSEL_MODELS } from "../../../internal/container-geometry/VESSEL_MODELS";
import { createDishArchetype } from "../../../internal/container-geometry/createDishArchetype";
import type { AutoMovieArchetypeVessel } from "./AutoMovieArchetypeVessel";

/** Constructs a ceramic model bowl with a supported interior and underside grip. */
export namespace AutoMovieArchetypeBowl {
  /**
   * Build an open ceramic bowl resting on its floor at model Y zero.
   *
   * The upward `edge` is the opening height. The `inside` rectangle lies on the
   * round floor, and the two-hand `body` grips from underneath.
   *
   * @param params Optional scene ID, a complete bowl catalogue model or a
   *   specimen's own sizes, and build. The default ID is `bowl`.
   * @param seed Numeric seed for an omitted model. Without it an omitted model
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBowl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBowl.Affordance,
    AutoMovieArchetypeBowl.Dimension
  > {
    return createDishArchetype("bowl", params, seed);
  }

  /** Recorded bowl labels `ikea365`, `sunnyDay18` and `sunnyDayCereal`. */
  export type Model = keyof typeof VESSEL_MODELS.bowl;

  /**
   * Recorded outside span and rim height in metres, and model mass in
   * kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /** Upward `edge` and supported `inside`, plus a two-hand underside `body` grip. */
  export type Affordance = "body" | "inside" | "edge";

  /** Optional scene ID, a recorded bowl model or a specimen's sizes, and build. */
  export interface IParams extends Omit<
    AutoMovieArchetypeVessel.IKindParams<"bowl">,
    "kind" | "model" | "lid"
  > {
    /** Selects one IKEA or Thomas bowl. A published bowl needs it without a seed. */
    model?: Model;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(VESSEL_MODELS.bowl),
  } as const;
}
