import type { AutoMovieVector3Tuple } from "../geometry/AutoMovieVector3Tuple";
import type { AutoMovieSolidChartVector4 } from "./AutoMovieSolidChartVector4";
import type { IAutoMovieLoftContract } from "./IAutoMovieLoftContract";
import type { IAutoMovieSolidHost } from "./IAutoMovieSolidHost";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

/**
 * Intersection trace requests and periodic curve readers over two owned
 * surfaces.
 */
export namespace IAutoMovieSolidIntersection {
  /** One point of the curve with both preimages and their parameter jets. */
  export interface IPoint {
    /**
     * The parameter in radians: part phase, footprint angle, or the current
     * normalized arc-guide phase.
     */
    t: number;

    /**
     * The part's periodic v coordinate in its actual chart units, radians for a
     * loft; unwrapped along the trace.
     */
    phi: number;

    /**
     * The part's u coordinate in its chart units, usually physical station
     * millimetres.
     */
    s: number;

    /**
     * The host face the point lies on: 0 for a single surface
     * (`IAutoMovieSolidAtlas`).
     */
    face: number;

    /**
     * The host face's u coordinate in its own chart units, usually physical
     * station millimetres.
     */
    y: number;

    /**
     * The host face's v coordinate in its own chart units; unwrapped when that
     * chart is periodic.
     */
    theta: number;

    /** The curve's point, mm. */
    point: AutoMovieVector3Tuple;

    /** `dC / dt`, mm per radian. */
    tangent: AutoMovieVector3Tuple;

    /**
     * Second world derivative d²C/dt² in millimetres per squared
     * trace-parameter unit.
     */
    second: AutoMovieVector3Tuple;

    /** `[s', phi', y', theta']` per radian of `t`. */
    rate: AutoMovieSolidChartVector4;

    /**
     * Second preimage derivatives [s'',phi'',y'',theta''] in each chart
     * component's units per squared trace-parameter unit.
     */
    rate2: AutoMovieSolidChartVector4;

    /**
     * Angle between the two surfaces' tangent planes, radians in `[0, pi / 2]`:
     * zero at a tangential contact.
     */
    angle: number;
  }

  /** The curve's parameter. */
  export type Parameter = IParameterPhase | IParameterAngle | IParameterArc;

  /** A traced closed loop. */
  export interface ICurve {
    /** The part's surface name. */
    part: string;

    /** The host's surface name. */
    host: string;

    /** The parameter it is traced by. */
    parameter: IAutoMovieSolidIntersection.Parameter;

    /**
     * Mutable points at uniform t from the seed over one 2pi turn, without a
     * repeated start. The at closure retains this same array, so readers must
     * not mutate it.
     */
    points: IAutoMovieSolidIntersection.IPoint[];

    /**
     * Whole turns the host's `v` makes over one turn of `t`; 0 for a loop that
     * encloses a region of the host's chart.
     */
    winding: number;

    /**
     * Whole turns the part's phase makes over one turn of `t`; 0 for a loop
     * that encloses a region of the part's chart (a part lying along its
     * host).
     */
    partWinding: number;

    /**
     * The curve at any parameter, corrected by Newton from the nearest traced
     * point.
     *
     * @param t The parameter, radians, any real value.
     * @returns The point, its phases on the branch of the traced point it
     *   starts from, or null where Newton fails there.
     */
    at(t: number): IAutoMovieSolidIntersection.IPoint | null;
  }

  /** What a trace needs. */
  export interface IInput {
    /** The attached part, `v` periodic. */
    part: IAutoMovieSolidSurface;

    /** The host. */
    host: IAutoMovieSolidHost.IInput;

    /** The seed: the part's phase and `[s, y, theta]` near the curve there. */
    seed: IInputSeed;

    /** The parameter; absent, the part's phase. */
    parameter?: IAutoMovieSolidIntersection.Parameter;

    /** Traced points over one turn, at least 8. */
    count: number;

    /**
     * Intended mm meeting tolerance; the existing solver combines position and
     * unscaled law residuals in one norm.
     */
    tolerance: number;

    /**
     * Least angle between the tangent planes, radians, under which a contact is
     * reported as tangential.
     */
    grazing: number;
  }

  /** The seed object of {@link IInput}. */
  export interface IInputSeed {
    /**
     * Initial part v in its original periodic chart units; phase mode uses it
     * as the starting radian parameter.
     */
    phi: number;

    /** Initial part u, usually station millimetres. */
    s: number;

    /** Initial host u on the selected face, in that face's chart units. */
    y: number;

    /** Initial host v on the selected face, in that face's chart units. */
    theta: number;

    /**
     * Zero-based host atlas face index, default 0; callers must supply a valid
     * index.
     */
    face?: number;
  }

  /** A trace's result: the curve, or null with the diagnostics that say why. */
  export interface IResult {
    /**
     * The curve; null when the seed finds no meeting or the loop does not
     * close.
     */
    curve: IAutoMovieSolidIntersection.ICurve | null;

    /** Observed rejection and grazing diagnostics, in their original order. */
    diagnostics: IAutoMovieLoftContract.IDiagnostic[];
  }

  /** The `kind: "phase"` variant of `Parameter`. */
  export interface IParameterPhase {
    /**
     * Uses the part's v directly as t; the current one-turn trace advances t by
     * 2pi, so this mode requires a compatible radian chart.
     */
    kind: "phase";
  }

  /** The `kind: "angle"` variant of `Parameter`. */
  export interface IParameterAngle {
    /**
     * Uses the rotating plane about centre as t in radians; the seed and
     * continuation choose its local branch.
     */
    kind: "angle";

    /** The footprint's centre, mm. */
    centre: AutoMovieVector3Tuple;

    /** The axis's direction, the host's outward normal there. */
    normal: AutoMovieVector3Tuple;

    /** The direction of `t = 0`; its part along `normal` is removed. */
    reference: AutoMovieVector3Tuple;
  }

  /** The `kind: "arc"` variant of `Parameter`. */
  export interface IParameterArc {
    /**
     * Requested arclength over the whole loop times a turn, for a long thin
     * part lying along its host (a lid, a lip, a helix rim, a groove), whose
     * half planes about one centre cross its curve twice. The loop is walked
     * first by pseudo-arclength continuation (each step on the plane square to
     * the curve's tangent at the predicted point). The accepted walk is sampled
     * at uniform accumulated chord distances, and the current parameter uses
     * its foot on the periodic cubic B-spline guide: `(P - Q(t)) . Q'(t) = 0`.
     * The resulting parameter approximates the intersection's exact arclength.
     */
    kind: "arc";
  }
}
