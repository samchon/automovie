import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SIEGE_ENGINE_COLORS } from "../../internal/siege-geometry/SIEGE_ENGINE_COLORS";
import { SIEGE_ENGINE_REFERENCE } from "../../internal/siege-geometry/SIEGE_ENGINE_REFERENCE";
import { createSiegeEngineArchetype } from "../../internal/siege-geometry/createSiegeEngineArchetype";
import { SIEGE_ENGINE_UNITS } from "../../internal/stage-mechanisms/SIEGE_ENGINE_UNITS";
import type { AutoMovieArchetypeSiegeEngine } from "../weapons/AutoMovieArchetypeSiegeEngine";

/** Counterweight trebuchets. */
export namespace AutoMovieArchetypeTrebuchet {
  /**
   * A counterweight trebuchet after Saimre (2006) and Hansen's replica: the
   * `trebuchet` of `AutoMovieArchetypeSiegeEngine`.
   *
   * It stands on its timber base at the origin, the long end of its throwing
   * arm level toward `+Z`.
   *
   * @param params The frame's width, the windlass, the weights, the release and
   *   any other size.
   * @param seed No size is drawn from it.
   * @returns The model, or every finding about the parameters.
   */
  export function create(
    params: AutoMovieArchetypeTrebuchet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  > {
    return createSiegeEngineArchetype(
      { ...params, id: params.id ?? "trebuchet", kind: "trebuchet" },
      seed,
    );
  }

  /**
   * The trebuchet's affordance ids:
   *
   * - `arm`: the throwing arm's hinge on its axle; a positive travel raises the
   *   long end, its reverse cocks it down.
   * - `counterweight`: the box on its pin at the short end, turning against the
   *   arm so it hangs plumb.
   * - `pouch`: the stone's cradle at the long end, riding the arm or a hung sling.
   * - `sling`: a hung sling's hinge at the arm's tip.
   * - `pin`: the release pin pulled to loose the arm.
   * - `winch`: the windlass between the posts, turning by its ratio with the arm.
   * - `frame`: the base's top.
   */
  export type Affordance = AutoMovieArchetypeSiegeEngine.Affordance;

  /** The trebuchet's dimensions. */
  export type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SIEGE_ENGINE_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    SIEGE_ENGINE_REFERENCE.trebuchet;

  /** The authored colors of a trebuchet whose author states none. */
  export const COLORS: Readonly<
    Record<AutoMovieArchetypeSiegeEngine.Colored, string>
  > = SIEGE_ENGINE_COLORS;

  /** The siege engine's parameters without its kind and what pulls it. */
  export type IParams = Omit<
    AutoMovieArchetypeSiegeEngine.IParams,
    "kind" | "pull"
  >;
}
