import type {
  IAutoMovieMotionProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { SIEGE_BANDS } from "../internal/siege-geometry/SIEGE_BANDS";
import { SIEGE_ENGINE_UNITS } from "../internal/stage-mechanisms/SIEGE_ENGINE_UNITS";
import { createTrebuchetArchetype } from "../internal/trebuchet/createTrebuchetArchetype";
import { launchTrebuchetArchetype } from "../internal/trebuchet/launchTrebuchetArchetype";
import { readTrebuchetRestBounds } from "../internal/trebuchet/readTrebuchetRestBounds";
import { swingTrebuchetArchetype } from "../internal/trebuchet/swingTrebuchetArchetype";
import type { AutoMovieArchetypeSiegeEngine } from "../weapons/AutoMovieArchetypeSiegeEngine";

/** Public operations for Auto Movie Archetype Trebuchet. */
export namespace AutoMovieArchetypeTrebuchet {
  /**
   * Articulated counterweight trebuchet based on Saimre (2006) / Hansen's replica.
   *
   * Stands on its timber base at Y = 0 with `+Y` up and the long throwing arm
   * pointing along `+Z` at rest. Exposes articulated `arm`, plumb-hanging
   * `counterweight`, arm-mounted `pouch` with folded sling spans, release
   * `pin`, windlass `winch` and crew `frame` affordances, with canonicalized
   * zero on rest transforms and affordance frames.
   *
   * @param params Optional scene identifier and dimension overrides inside the
   *   trebuchet's bands.
   * @param seed Resolves unspecified dimensions inside their bands; absent,
   *   the midpoint of each band.
   * @returns The admitted trebuchet archetype or independent authored findings.
   */
  export function create(
    params: AutoMovieArchetypeTrebuchet.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  > {
    return createTrebuchetArchetype(params, seed);
  }

  /**
   * Build the throwing arm's pendulum swing track from release for
   * `AutoMovieMotionProp.articulate`, publishing `launch:arm` at `release`.
   *
   * @param engine The trebuchet archetype.
   * @param start Film second at which the release pin frees the arm.
   * @returns The throwing arm's pendulum track.
   */
  export function swing(
    engine: AutoMovieArchetype<Affordance, Dimension>,
    start: number,
  ): IAutoMovieMotionProp.ITrack<Affordance> {
    return swingTrebuchetArchetype(engine, start);
  }

  /**
   * Compute the stone's model-space launch origin and tangential velocity at
   * the throwing arm's release travel.
   *
   * @param engine The trebuchet archetype.
   * @param rate Arm angular rate at release, degrees per second.
   * @returns The pouch origin and tangential velocity in model space.
   */
  export function launch(
    engine: AutoMovieArchetype<Affordance, Dimension>,
    rate: number,
  ): ILaunch {
    return launchTrebuchetArchetype(engine, rate);
  }

  /**
   * Read the closed-form axis-aligned rest bounds of the trebuchet's solids.
   *
   * @param engine The trebuchet archetype at rest.
   * @returns Canonicalized minimum, maximum and extent vectors in metres.
   */
  export function bounds(
    engine: AutoMovieArchetype<Affordance, Dimension>,
  ): IBounds {
    return readTrebuchetRestBounds(engine);
  }

  /**
   * The trebuchet's affordance ids:
   *
   * - `arm`: throwing arm hinge on the cross-shaft axle; positive travel
   *   raises the long end, reverse cocks it down.
   * - `counterweight`: hanging counterweight box on the short arm pin,
   *   following `arm` at ratio `-1` so it hangs plumb.
   * - `pouch`: stone cradle socket at the long end, riding `arm`, joined by
   *   folded `sling-left` and `sling-right` spans.
   * - `pin`: release pin slider pulled to loose the arm.
   * - `winch`: cross-post windlass crank coupled to `arm` by `-winchRatio`.
   * - `frame`: timber base surface.
   */
  export type Affordance = AutoMovieArchetypeSiegeEngine.Affordance;

  /** The trebuchet's drawn and derived dimensions. */
  export type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = SIEGE_ENGINE_UNITS;

  /** The trebuchet's dimension bands. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieArchetypeBand>>
  > = SIEGE_BANDS.trebuchet;

  /** Optional scene id and dimension overrides for a counterweight trebuchet. */
  export type IParams = Omit<AutoMovieArchetypeSiegeEngine.IParams, "kind">;

  /** Model-space pouch origin and tangential stone velocity at release. */
  export type ILaunch = AutoMovieArchetypeSiegeEngine.ILaunch;

  /** Axis-aligned rest bounds of the trebuchet in model metres. */
  export interface IBounds {
    /** Minimum corner in model metres. */
    readonly min: IAutoMovieVector3;

    /** Maximum corner in model metres. */
    readonly max: IAutoMovieVector3;

    /** Overall width, height and depth in metres. */
    readonly size: IAutoMovieVector3;
  }
}
