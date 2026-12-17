import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { SIEGE_BANDS } from "../internal/siege-geometry/SIEGE_BANDS";
import { SIEGE_ENGINE_KINDS } from "../internal/stage-mechanisms/SIEGE_ENGINE_KINDS";
import { SIEGE_ENGINE_UNITS } from "../internal/stage-mechanisms/SIEGE_ENGINE_UNITS";
import { createSiegeEngineArchetype } from "../internal/stage-mechanisms/createSiegeEngineArchetype";

/** Trebuchets and mangonels that throw a stone. */
export namespace AutoMovieArchetypeSiegeEngine {
  /**
   * A siege engine that throws a stone: a counterweight trebuchet, its arm
   * swung up by a box hanging from its short end, or a mangonel, a traction
   * trebuchet whose short end the crew hauls down, its pull taken as the weight
   * that would pull as hard.
   *
   * The engine stands on its base at the origin, its arm across its posts'
   * crossshaft, the long end toward `+Z` and level at rest. `arm` is the
   * throwing arm's hinge, a positive travel raising the long end; it is cocked
   * by its reverse, the long end down. The unsourced arm/cradle section is
   * designed together to clear model floor zero over every declared angle;
   * fixed base/control stock stays separate. A trebuchet's `counterweight`
   * hangs from the short end on a hinge that turns against the arm, so it stays
   * plumb. `pouch` is the inner floor of the real-section arm-tip cradle,
   * joined to the arm by two folded sling spans, with no independent sling
   * swing. `pin` is the real release rod, its cocked-tip drawbar and fixed
   * guide/trestle. `winch` is the cross-post windlass with its radial crank and
   * axial grip, turning by its ratio as the arm is wound. `frame` is the base
   * the crew stands on. `armMass`, `counterweight` and `projectile` describe
   * the throwing arm and are separate from the shares of the parts in `mass`.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, the middle of each band.
   * @returns The admitted model or independent authored input findings.
   * @throws {RangeError} If no positive representable moving section or fitting
   *   clears its complete declared angular floor domain.
   */
  export function create(
    params: AutoMovieArchetypeSiegeEngine.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeSiegeEngine.Affordance,
    AutoMovieArchetypeSiegeEngine.Dimension
  > {
    return createSiegeEngineArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `trebuchet`: a counterweight trebuchet.
   * - `mangonel`: a mangonel, a traction trebuchet pulled by a crew.
   */
  export type Kind = "trebuchet" | "mangonel";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = SIEGE_ENGINE_KINDS;

  /**
   * The affordance ids:
   *
   * - `arm`: the throwing arm's hinge on its axle, a positive travel raising the
   *   long end, its reverse cocking it down.
   * - `counterweight`: a trebuchet's hanging box on its pin at the short end,
   *   turning against the arm so it hangs plumb.
   * - `pouch`: where the stone sits at the long end, facing up; it rides the arm.
   * - `pin`: the release pin the crew pulls.
   * - `winch`: the windlass at the posts' foot, turning by its ratio as the arm
   *   is wound down.
   * - `frame`: the base the crew stands on.
   */
  export type Affordance =
    | "arm"
    | "counterweight"
    | "pouch"
    | "pin"
    | "winch"
    | "frame";

  /**
   * The dimensions, metres unless stated:
   *
   * - `armLength`: the arm's long end from the axle; `shortArm`: its short end.
   * - `armMass`, `counterweight`, `projectile`: the beam's, the hanging box's
   *   (or, for a mangonel, the weight that pulls as hard as its crew) and the
   *   stone's, kilograms.
   * - `axleHeight`: the axle above the ground; `frameWidth`: between the posts.
   * - `cocked`: how far the long end is drawn down from level, degrees; `reach`:
   *   how far it rises past level, derived: through its rest, straight up, and
   *   as far again; `release`: the arm's travel at which the stone leaves,
   *   degrees.
   * - `winchRadius`: the windlass's handles' radius; `winchRatio`: its turns per
   *   turn of the arm.
   * - `mass`: the whole engine, kilograms.
   */
  export type Dimension =
    | "armLength"
    | "shortArm"
    | "armMass"
    | "counterweight"
    | "projectile"
    | "axleHeight"
    | "frameWidth"
    | "cocked"
    | "reach"
    | "release"
    | "winchRadius"
    | "winchRatio"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = SIEGE_ENGINE_UNITS;

  /**
   * The parameters: the kind, and any dimension fixed to a value inside its
   * band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which engine. */
    kind: Kind;

    /** The model's id, unique in a scene; `siegeEngine` when absent. */
    id?: string;
  }

  /** The band of each dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = SIEGE_BANDS;
}
