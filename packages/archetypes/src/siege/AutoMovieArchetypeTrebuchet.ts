import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { SIEGE_BANDS } from "../internal/siege-geometry/SIEGE_BANDS";
import { createSiegeEngineArchetype } from "../internal/siege-geometry/createSiegeEngineArchetype";
import { SIEGE_ENGINE_UNITS } from "../internal/stage-mechanisms/SIEGE_ENGINE_UNITS";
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
   * @param params The model's id and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, the middle of each band.
   * @returns The model, or every finding about the parameters.
   */
  export function create(
    params: AutoMovieArchetypeTrebuchet.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  > {
    return createSiegeEngineArchetype(
      { ...params, id: params?.id ?? "trebuchet", kind: "trebuchet" },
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
   * - `pouch`: the stone's cradle at the long end, riding the arm.
   * - `pin`: the release pin pulled to loose the arm.
   * - `winch`: the windlass between the posts, turning by its ratio with the arm.
   * - `frame`: the base's top.
   */
  export type Affordance = AutoMovieArchetypeSiegeEngine.Affordance;

  /** The trebuchet's dimensions. */
  export type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = SIEGE_ENGINE_UNITS;

  /** The band of each dimension. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieArchetypeBand>>
  > = SIEGE_BANDS.trebuchet;

  /** The model's id, and any dimension fixed to a value inside its band. */
  export type IParams = Omit<AutoMovieArchetypeSiegeEngine.IParams, "kind">;
}
