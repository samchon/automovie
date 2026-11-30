import {
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanForceSite,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanForce } from "../perform/internal/HumanForce";

/**
 * The mechanics of a force exchanged through grips: the pull that draws a
 * partner off balance (kuzushi), the counter-lean that resists it, and a
 * throw's rotation about the thrower's fulcrum.
 *
 * - **Off-balancing.** The partner is a linear inverted pendulum of its own mass
 *   `M` and length `l`
 *   (`AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum`), with
 *   eigenfrequency `ω = sqrt(g / l)` (Hof, Gazendam and Sinke 2005). A constant
 *   horizontal pull `F` at rest gives `x'' = ω² x + F / M`, so the centre moves
 *   `x(t) = (F / M ω²)(cosh ωt - 1)` along the pull and its extrapolated centre
 *   `x + x' / ω` is `(F / M ω²)(e^{ωt} - 1)`. It leaves the base where the base
 *   ends along the pull, `e` from the centre, at `T = ln(1 + e M ω² / F) / ω`;
 *   the pull that breaks the base at a declared `T` is `F = e M ω² / (e^{ωT} -
 *   1)`.
 * - **Resistance.** A resisting partner leans against the pull until the moments
 *   about the base balance: the pull at grip height `h` shifts the centre of
 *   pressure `F h / (M g)` toward the pull (static moment balance), and the
 *   resistance holds while that shift stays within the base's extent along the
 *   pull.
 * - **Throw.** Once the base is broken, the thrower's fulcrum carries the
 *   partner, who turns about it as a rigid body: `I φ'' = M g r sin φ + τ`,
 *   with `φ` the angle of the centre from the vertical through the fulcrum, `r`
 *   its distance, `I = I_c + M r²` (parallel axes) and `τ` the pull's moment
 *   about the fulcrum while the pull lasts. It starts from the momentum the
 *   pull left, `φ'(0) = v_t / r`, and is released where the centre comes level
 *   with the fulcrum on its far side, `φ = π / 2`. A swing whose rate falls to
 *   zero before the vertical cannot carry the partner over.
 *
 * The pull, the break and the resistance are closed forms. The swing is a
 * physical phase, integrated once when it is made and read by time afterwards.
 * The phases' timing (kuzushi, tsukuri, kake) is not taken from a study of
 * seoi-nage: the instants are the mechanics' own, from the forces and the
 * bodies. Every member is pure: the same props give the same result in any
 * order.
 */
export namespace AutoMovieMotionHumanForce {
  /**
   * How far a base extends from a centre along a horizontal direction.
   *
   * This is the distance the centre's floor point travels along the direction
   * before it leaves the convex hull of the support points. Heights are
   * ignored.
   *
   * @param props The centre, the direction and the support points.
   * @returns Metres. Zero when the centre already lies outside the hull, or
   *   when the hull has fewer than three corners.
   */
  export function edge(props: IAutoMovieMotionHumanForce.IEdgeProps): number {
    const { centre, direction } = props;
    const hull: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(
      props.support,
    );
    if (hull.length < 3) return 0;
    let nearest: number = Number.POSITIVE_INFINITY;
    let inside: boolean = true;
    for (let i: number = 0; i < hull.length; i++) {
      const a: IAutoMovieVector3 = hull[i]!;
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      const ex: number = b.x - a.x;
      const ez: number = b.z - a.z;

      // Counter-clockwise hull: the inside is on each edge's left.
      const side: number = ex * (centre.z - a.z) - ez * (centre.x - a.x);
      if (side < 0) inside = false;
      const denominator: number = direction.x * ez - direction.z * ex;
      if (Math.abs(denominator) <= Number.EPSILON) continue;
      const t: number =
        ((a.x - centre.x) * ez - (a.z - centre.z) * ex) / denominator;
      const u: number =
        ((a.x - centre.x) * direction.z - (a.z - centre.z) * direction.x) /
        denominator;
      if (t > 0 && u >= 0 && u <= 1) nearest = Math.min(nearest, t);
    }
    return inside && nearest < Infinity ? nearest : 0;
  }

  /**
   * A partner drawn by a constant horizontal pull from rest, read by time.
   *
   * The centre moves `x(t) = (F / M ω²)(cosh ωt - 1)` along the pull at the
   * speed `x'(t) = (F / M ω) sinh ωt`. Its extrapolated centre is `x + x' / ω`.
   * Negative seconds read the rest state.
   *
   * @param props The partner's mass, its eigenfrequency and the pull.
   * @returns The pendulum's readers.
   */
  export function pendulum(
    props: IAutoMovieMotionHumanForce.IPendulumProps,
  ): IAutoMovieMotionHumanForce.IPendulum {
    const w: number = props.frequency;
    const a: number = props.force / (props.mass * w * w);
    return {
      offset: (seconds: number): number =>
        position(a, w * Math.max(0, seconds)),
      sample: (seconds: number): IAutoMovieMotionHumanForce.IDrawnResult =>
        state(w, a, Math.max(0, seconds)),
    };
  }

  /**
   * The centre's state along a constant pull at one second: `pendulum` read
   * once.
   *
   * @param props The partner's mass, its eigenfrequency, the pull and the
   *   seconds since the pull started.
   * @returns The offset in metres, the speed in metres per second and the
   *   extrapolated offset in metres, all along the pull.
   */
  export function drawn(
    props: IAutoMovieMotionHumanForce.IDrawnProps,
  ): IAutoMovieMotionHumanForce.IDrawnResult {
    const w: number = props.frequency;
    return state(
      w,
      props.force / (props.mass * w * w),
      Math.max(0, props.seconds),
    );
  }

  /**
   * The constant horizontal pull that breaks a base at a declared instant.
   *
   * The pull is `F = e M ω² / (e^{ωT} - 1)`, at which the extrapolated centre
   * reaches the base's edge `e` at `T`.
   *
   * Refuses with `parameter` when the mass, the frequency, the edge or the
   * instant is not positive, naming the first at fault.
   *
   * @param props The partner's mass, its eigenfrequency, the base's extent
   *   along the pull and the instant.
   * @returns Newtons.
   */
  export function breaking(
    props: IAutoMovieMotionHumanForce.IBreakingProps,
  ): number {
    for (const axis of POSITIVE)
      if (props[axis] <= 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value: props[axis],
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: null,
            unit: UNITS[axis],
            open: "minimum",
          },
          reason: `a pull breaks a base only with a positive ${axis}`,
          fix: `give a positive ${axis}`,
        });
    const { mass, frequency, edge, seconds } = props;
    return (
      (edge * mass * frequency * frequency) / Math.expm1(frequency * seconds)
    );
  }

  /**
   * When a constant pull breaks a base: the inverse of `breaking`.
   *
   * The instant is `T = ln(1 + e M ω² / F) / ω`.
   *
   * @param props The partner's mass, its eigenfrequency, the base's extent
   *   along the pull and the pull.
   * @returns Seconds since the pull began; `Infinity` for a pull of zero or
   *   less, which never breaks the base.
   */
  export function broken(
    props: IAutoMovieMotionHumanForce.IBrokenProps,
  ): number {
    const { mass, frequency, edge, force } = props;
    if (force <= 0) return Number.POSITIVE_INFINITY;
    return (
      Math.log1p((edge * mass * frequency * frequency) / force) / frequency
    );
  }

  /**
   * How far a resisting partner's centre of pressure moves toward a pull.
   *
   * The shift is the pull's moment at grip height over the weight, `F h / (M
   * g)`, by static moment balance.
   *
   * @param props The partner's mass, the pull, the grip's height, the base's
   *   extent along the pull and the gravity.
   * @returns Metres toward the pull, or null when the shift passes the base's
   *   extent, where no counter-lean resists.
   */
  export function resisted(
    props: IAutoMovieMotionHumanForce.IResistedProps,
  ): number | null {
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    const shift: number = (props.force * props.height) / (props.mass * gravity);
    return shift <= props.edge ? shift : null;
  }

  /**
   * A throw's swing over the fulcrum, from the momentum the pull left to the
   * release where the centre comes level with the fulcrum.
   *
   * The body turns as a rigid body, `I φ'' = M g r sin φ + τ`, with `I = I_c +
   * M r²` by parallel axes and `τ` the pull's moment while it lasts. The swing
   * is integrated once here, by fourth-order Runge-Kutta at the engine's
   * trajectory step, in spans of the pendulum's time scale `sqrt(I / M g r)`.
   * The release is the first second at which `φ` reaches `π / 2`, bisected to
   * the step's square. Readings hold at the release.
   *
   * @param props The partner's mass, its inertia about its centre on the
   *   swing's axis, the centre's distance from the fulcrum, the starting angle
   *   and rate, the pull's moment and duration, and the gravity.
   * @returns The swing, or null when the rate falls to zero before the release
   *   after the pull's drive has ended: a swing that cannot carry the body
   *   over.
   */
  export function swing(
    props: IAutoMovieMotionHumanForce.ISwingProps,
  ): IAutoMovieMotionHumanForce.ISwing | null {
    const { mass, radius } = props;
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    const moment: number = props.inertia + mass * radius * radius;
    const k: number = (mass * gravity * radius) / moment;
    const span: number = 1 / Math.sqrt(k);
    const until: number = props.until ?? 0;
    const drive: number = (props.torque ?? 0) / moment;
    function rate(
      t: number,
      x: readonly number[],
    ): IAutoMovieIntegrateMotionTrajectory.IRate {
      return {
        dx: [x[1]!, k * Math.sin(x[0]!) + (t < until ? drive : 0)],
      };
    }
    const spans: IAutoMovieIntegrateMotionTrajectory.ITrajectory[] = [];
    let start: readonly number[] = [props.angle, props.rate];
    let t0: number = 0;
    for (;;) {
      const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f: rate,
          x0: start,
          t0,
          t1: t0 + span,
          h: AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
        });
      spans.push(trajectory);
      const end: readonly number[] = trajectory.at(t0 + span).x;
      if (end[0]! >= Math.PI / 2) break;
      // While the pull still drives it, a body carried the other way by the
      // momentum it broke with is turned back; with the pull gone, a rate
      // fallen to none is a swing that has stopped.
      if (end[1]! <= 0 && t0 + span >= until) return null;
      start = end;
      t0 += span;
    }
    function at(seconds: number): readonly number[] {
      const index: number = Math.min(
        spans.length - 1,
        Math.max(0, Math.floor(seconds / span)),
      );
      return spans[index]!.at(seconds).x;
    }
    const last: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      spans[spans.length - 1]!;
    const release: number = AutoMovieEngineMath.bracketedBisection(
      (seconds: number): boolean => at(seconds)[0]! < Math.PI / 2,
      last.t0,
      last.t1,
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep() ** 2,
    );
    return {
      release,
      angle: (seconds: number): number => at(Math.min(release, seconds))[0]!,
      rate: (seconds: number): number => at(Math.min(release, seconds))[1]!,
      sample: (
        seconds: number,
      ): IAutoMovieMotionHumanForce.ISwingSampleResult => {
        const read: readonly number[] = at(Math.min(release, seconds));
        return { angle: read[0]!, rate: read[1]! };
      },
    };
  }

  /**
   * A pull as the force input's sustained records.
   *
   * The pull is spread equally over the grip sites and is constant over the
   * window.
   *
   * @param props The pulled person, the grip sites, the horizontal direction,
   *   the force and the window.
   * @returns One record per grip site, none for no site.
   */
  export function sustained(
    props: IAutoMovieMotionHumanForce.ISustainedProps,
  ): IAutoMovieMotionHumanSustainedForce[] {
    const each: number =
      props.sites.length === 0 ? 0 : props.force / props.sites.length;
    return props.sites.map(
      (
        site: AutoMovieHumanForceSite.Input,
      ): IAutoMovieMotionHumanSustainedForce => ({
        kind: "sustained",
        subject: props.subject,
        at: HumanForce.prepareSite(site),
        from: props.from,
        to: props.to,
        force: {
          type: "constant",
          value: AutoMovieEngineVector3.scale(props.direction, each),
        },
      }),
    );
  }
}

/*
 * The pendulum's offset `a (cosh φ - 1)` at the phase `φ = ω t`, with
 * `a = F / M ω²`. Every reader shares this one expression, so a reading by
 * `offset` and one by `sample` agree to the bit.
 */
function position(a: number, phase: number): number {
  return a * (Math.cosh(phase) - 1);
}

/*
 * The pendulum's state at `t` seconds, `t` already clamped to the rest state.
 */
function state(
  w: number,
  a: number,
  t: number,
): IAutoMovieMotionHumanForce.IDrawnResult {
  const phase: number = w * t;
  const offset: number = position(a, phase);
  const speed: number = a * w * Math.sinh(phase);
  return { offset, speed, extrapolated: offset + speed / w };
}

/*
 * The breaking pull's inputs that must be positive, in the order a refusal
 * names them.
 */
const POSITIVE: readonly BreakingAxis[] = [
  "mass",
  "frequency",
  "edge",
  "seconds",
];

/*
 * Each breaking input's unit, for a refusal's feasible range.
 */
const UNITS: Readonly<Record<BreakingAxis, string>> = {
  mass: "kg",
  frequency: "1/s",
  edge: "m",
  seconds: "s",
};

/*
 * The breaking pull's input names.
 */
type BreakingAxis = keyof IAutoMovieMotionHumanForce.IBreakingProps;
