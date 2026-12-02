import type {
  AutoMovieEasing,
  AutoMoviePathGround,
  IAutoMovieClassifyLocomoteGroundDisplacement,
  IAutoMovieExpression,
  IAutoMovieFollowPathMotion,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieKeyframe,
  IAutoMovieMinimumJerk,
  IAutoMovieMotion,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMoviePathFrame,
  IAutoMoviePathLocomotion,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSpeedProfile,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWarpRoot,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import { AutoMovieEngineMotionWarp } from "./AutoMovieEngineMotionWarp";
import { AutoMovieEngineLocomoteGroundEpsilon } from "./AutoMovieEngineLocomoteGroundEpsilon";
import { MotionTrajectoryRead } from "./internal/trajectory/MotionTrajectoryRead";
import { MotionTrajectoryRotation } from "./internal/trajectory/MotionTrajectoryRotation";
import { MotionTrajectoryStepper } from "./internal/trajectory/MotionTrajectoryStepper";

/** Public operations for Auto Movie Engine Motion Trajectory. */
export namespace AutoMovieEngineMotionTrajectory {
  /**
   * Progress along a path in time from speed marks: how far a moving thing has
   * gone and how fast it goes at any film second, with its acceleration and
   * braking bounded, in closed form.
   *
   * The path is cut into stretches, each ending at a speed mark. A distance
   * stretch covers a stated length and ends at its mark: from the speed it
   * enters at, the mover accelerates at the profile's acceleration toward the
   * stretch's cap, holds it, and brakes at the profile's deceleration so as to
   * reach the mark exactly at the stretch's end; a stretch too short to reach
   * its cap peaks where accelerating and braking meet. A seconds stretch lasts
   * a stated time and changes speed at a constant rate from its entry to its
   * mark, the one profile two speeds and a duration fix. The mover may start
   * already moving and end still moving, and it holds at the path's start until
   * the profile's first second. A distance stretch entered and left at its cap
   * holds that speed throughout and reads neither rate, so a path run at one
   * speed needs none; a stretch that changes speed needs the rates it uses.
   * Every phase therefore has a constant acceleration, so distance is quadratic
   * in time and time a square root of distance.
   *
   * A braking phase is evaluated back from its end, so a distance stretch ends
   * at its stretch's length and its mark exactly, with no rounding carried in
   * from the phases before it.
   *
   * @param props The start, the rates and the stretches.
   * @returns The profile.
   * @throws {Error} When the start, a given rate, a speed, a length, a duration
   *   or a cap is not in its range, a stretch that changes speed lacks a rate
   *   it needs, a distance stretch's mark lies outside what its length can
   *   reach, its cap is below its entry or its mark, or a seconds stretch
   *   changes speed faster than the rates allow.
   */
  export function speedProfile(
    props: IAutoMovieSpeedProfile.IProps,
  ): IAutoMovieSpeedProfile.IProfile {
    function fail(what: string): never {
      throw new Error(`speedProfile: ${what}`);
    }
    const admitRate = (name: string, rate: number | undefined): void => {
      if (rate !== undefined && rate <= 0)
        fail(`${name} ${rate} is not positive`);
    };
    admitRate("acceleration", props.acceleration);
    admitRate("deceleration", props.deceleration);
    // A rate is read only by a stretch that changes speed; one that needs a missing rate fails there.
    const prepareRate =
      (name: string, rate: number | undefined): ((k: number) => number) =>
      (k: number): number =>
        rate ??
        fail(`stretch ${k} changes speed, which needs the profile's ${name}`);
    const accelerationFor: (k: number) => number = prepareRate(
      "acceleration",
      props.acceleration,
    );
    const decelerationFor: (k: number) => number = prepareRate(
      "deceleration",
      props.deceleration,
    );
    if (props.speed < 0) fail(`the start speed ${props.speed} is negative`);

    const phases: IAutoMovieSpeedProfile.IPhase[] = [];
    const stretches: IAutoMovieSpeedProfile.IStretch[] = [];
    let t: number = props.start;
    let s: number = 0;
    let v: number = props.speed;
    for (const [k, stretch] of props.stretches.entries()) {
      const end: number = stretch.speed;
      if (end < 0) fail(`stretch ${k}'s speed ${end} is negative`);
      if (stretch.kind === "seconds") {
        // One constant rate from the entry speed to the mark over the stated time.
        const duration: number = stretch.duration;
        if (duration <= 0)
          fail(`stretch ${k}'s duration ${duration} is not positive`);
        const change: number = (end - v) / duration;
        if (change > 0 && change > accelerationFor(k))
          fail(
            `stretch ${k} speeds up at ${change} m/s squared, past the acceleration ${props.acceleration}`,
          );
        if (change < 0 && -change > decelerationFor(k))
          fail(
            `stretch ${k} slows at ${-change} m/s squared, past the deceleration ${props.deceleration}`,
          );
        const to: number = s + ((v + end) * duration) / 2;
        phases.push({
          start: t,
          end: t + duration,
          from: s,
          to,
          speed: v,
          acceleration: change,
          anchor: "start",
          stretch: k,
        });
        stretches.push({
          start: t,
          end: t + duration,
          from: s,
          to,
          peak: Math.max(v, end),
          up: change > 0 ? duration : 0,
          level: change === 0 ? duration : 0,
          down: change < 0 ? duration : 0,
        });
        t += duration;
        s = to;
        v = end;
        continue;
      }

      // A distance stretch: accelerate toward the cap, hold, brake onto the mark.
      const length: number = stretch.length;
      const cap: number = stretch.cap;
      if (length <= 0)
        fail(`stretch ${k}'s length ${length} is not positive`);
      if (cap <= 0 || cap < v || cap < end)
        fail(
          `stretch ${k}'s cap ${cap} is not positive or lies below its entry ${v} or its mark ${end}`,
        );
      // A stretch entered at its cap never speeds up and one that ends at it never slows; each reads only the rate it uses, and its peak is its cap.
      const rises: boolean = v < cap;
      const falls: boolean = end < cap;
      // A rate the stretch does not use still labels its empty phase when given, so a profile with both rates lays as it always has.
      const a: number = rises
        ? accelerationFor(k)
        : (props.acceleration ?? 0);
      const b: number = falls
        ? decelerationFor(k)
        : (props.deceleration ?? 0);
      const highest: number = rises ? Math.sqrt(v * v + 2 * a * length) : v;
      const lowest: number = falls
        ? Math.sqrt(Math.max(0, v * v - 2 * b * length))
        : v;
      if (end < lowest || end > highest)
        fail(
          `stretch ${k}'s mark ${end} lies outside the ${lowest} to ${highest} m/s its length reaches`,
        );
      const peak: number =
        rises && falls
          ? Math.min(
              cap,
              Math.sqrt(
                (2 * length * a * b + b * v * v + a * end * end) / (a + b),
              ),
            )
          : cap;
      const up: number = rises ? (peak - v) / a : 0;
      const down: number = falls ? (peak - end) / b : 0;
      const upDistance: number = ((v + peak) * up) / 2;
      const downDistance: number = ((peak + end) * down) / 2;
      const level: number = (length - upDistance - downDistance) / peak;
      const finish: number = s + length;
      const cruising: number = t + up;
      const braking: number = cruising + level;
      phases.push(
        {
          start: t,
          end: cruising,
          from: s,
          to: s + upDistance,
          speed: v,
          acceleration: a,
          anchor: "start",
          stretch: k,
        },
        {
          start: cruising,
          end: braking,
          from: s + upDistance,
          to: finish - downDistance,
          speed: peak,
          acceleration: 0,
          anchor: "start",
          stretch: k,
        },
        {
          start: braking,
          end: braking + down,
          from: finish - downDistance,
          to: finish,
          speed: end,
          acceleration: -b,
          anchor: "end",
          stretch: k,
        },
      );
      stretches.push({
        start: t,
        end: braking + down,
        from: s,
        to: finish,
        peak,
        up,
        level,
        down,
      });
      t = braking + down;
      s = finish;
      v = end;
    }

    const length: number = s;
    const first: number = props.start;
    const last: number = t;
    const moving: readonly IMoving[] = phases.map(prepareMoving);
    const arrivals: readonly ((distance: number) => number)[] =
      phases.map(prepareArrival);
    const inTime: IReaching = reachingPhases(
      phases.map(({ end }: IAutoMovieSpeedProfile.IPhase): number => end),
    );
    const inDistance: IReaching = reachingPhases(
      phases.map(({ to }: IAutoMovieSpeedProfile.IPhase): number => to),
    );
    const phaseAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        inTime.ends.length,
        (index: number): number => inTime.ends[index]!,
      );
    const phaseReaching: (distance: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        inDistance.ends.length,
        (index: number): number => inDistance.ends[index]!,
      );
    function at(t: number): IAutoMovieSpeedProfile.IState {
      // Held at the start before the first second, then moving at the start speed from it.
      if (t < first) return { distance: 0, speed: 0, acceleration: 0 };
      if (phases.length === 0 || t === first)
        return { distance: 0, speed: props.speed, acceleration: 0 };
      const clamped: number = Math.min(last, t);
      // The last second is the last phase's that reaches it.
      const index: number =
        inTime.phases[
          Math.min(inTime.phases.length - 1, phaseAfter(clamped))
        ]!;
      return {
        ...moving[index]!(clamped),
        acceleration: t > last ? 0 : phases[index]!.acceleration,
      };
    }
    function when(distance: number): number {
      const d: number = Math.max(0, Math.min(length, distance));
      const index: number | undefined = inDistance.phases[phaseReaching(d)];
      if (index === undefined) return phases.length === 0 ? first : last;
      return arrivals[index]!(d);
    }
    return {
      phases,
      stretches,
      start: first,
      end: last,
      length,
      peak: stretches.reduce(
        (most: number, stretch: IAutoMovieSpeedProfile.IStretch): number =>
          Math.max(most, stretch.peak),
        props.speed,
      ),
      at,
      when,
    };
  }

  /**
   * The speeds a stretch of a length can end at from an entry speed under the
   * rates: from braking all the way to accelerating all the way.
   *
   * @param speed The entry speed, metres per second.
   * @param length The stretch's length, metres.
   * @param acceleration The acceleration, metres per second squared.
   * @param deceleration The braking, metres per second squared.
   * @returns The least and greatest end speed, metres per second; the least is
   *   0 when the stretch is long enough to stop in.
   */
  export function speedProfileReach(
    speed: number,
    length: number,
    acceleration: number,
    deceleration: number,
  ): IAutoMovieSpeedProfile.IReachResult {
    return {
      minimum: Math.sqrt(Math.max(0, speed * speed - 2 * deceleration * length)),
      maximum: Math.sqrt(speed * speed + 2 * acceleration * length),
    };
  }

  /**
   * A point moved by overlapping minimum-jerk units, each adding its own
   * displacement over its own time window.
   *
   * Flash and Henis (1991, J. Cogn. Neurosci. 3:220) and Henis and Flash (1995)
   * found that when a target jumps during a reach, the observed hand path is
   * fitted best by superposing a second minimum-jerk unit, from the old target
   * to the new one, on the unmodified first, rather than by aborting and
   * re-planning; Meyer et al. (1988) model corrective submovements the same
   * way. Because every unit is a quintic with zero velocity and acceleration at
   * its ends, the sum is continuous in position, velocity and acceleration at
   * every unit's start and end, ends at rest at the origin plus every
   * displacement, and equals the first unit alone when a later unit's
   * displacement is zero. position reads only that same accumulated point,
   * omitting derivative profiles and velocity/acceleration/state records. Every
   * unit still receives its original positive-duration check and
   * normalized-time admission; an empty unit list performs no time admission,
   * as in the complete reader.
   *
   * @param units Displacements in metres with their start and end in seconds.
   * @returns A reader of the position (m), velocity (m/s) and acceleration
   *   (m/s²) by where the point starts, metres, and `t` seconds.
   */
  export function prepareSuperposeMinimumJerk(
    units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
  ): (
    origin: IAutoMovieVector3,
    t: number,
  ) => IAutoMovieSuperposeMinimumJerk.IState {
    const prepared: readonly IPreparedUnit[] = units.map(
      (unit: IAutoMovieSuperposeMinimumJerk.IUnit): IPreparedUnit => {
        const duration: number = unit.end - unit.start;
        return {
          displacement: unit.displacement,
          duration,
          square: duration * duration,
          ratio: prepareUnitRatio(unit),
        };
      },
    );
    const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (
      origin: IAutoMovieVector3,
      t: number,
    ): IAutoMovieSuperposeMinimumJerk.IState => {
      const position: IAutoMovieVector3 = { ...origin };
      const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const acceleration: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const { displacement, duration, square, ratio } of prepared) {
        const { s, ds, dds }: IAutoMovieMinimumJerk.IProfile = profile(
          ratio(t),
        );
        position.x += displacement.x * s;
        position.y += displacement.y * s;
        position.z += displacement.z * s;
        velocity.x += (displacement.x * ds) / duration;
        velocity.y += (displacement.y * ds) / duration;
        velocity.z += (displacement.z * ds) / duration;
        acceleration.x += (displacement.x * dds) / square;
        acceleration.y += (displacement.y * dds) / square;
        acceleration.z += (displacement.z * dds) / square;
      }
      return { position, velocity, acceleration };
    };
  }

  /**
   * The same accumulated position in metres, with one fresh point and no
   * velocity/acceleration/state records. Original unit order, positive-duration
   * admission, normalized-time refusal and position arithmetic remain; empty
   * units return a fresh origin clone without adding a time check.
   */
  export function prepareSuperposeMinimumJerkPosition(
    units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
  ): (origin: IAutoMovieVector3, t: number) => IAutoMovieVector3 {
    const prepared: readonly {
      displacement: IAutoMovieVector3;
      ratio: (t: number) => number;
    }[] = units.map(
      (
        unit: IAutoMovieSuperposeMinimumJerk.IUnit,
      ): { displacement: IAutoMovieVector3; ratio: (t: number) => number } => ({
        displacement: unit.displacement,
        ratio: prepareUnitRatio(unit),
      }),
    );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (origin: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
      const position: IAutoMovieVector3 = { ...origin };
      for (const { displacement, ratio } of prepared) {
        const s: number = share(ratio(t));
        position.x += displacement.x * s;
        position.y += displacement.y * s;
        position.z += displacement.z * s;
      }
      return position;
    };
  }

  /**
   * A trajectory planned once and read by time: the solution of `dx/dt = f(t,
   * x)` from `t0` to `t1` by classical fourth-order Runge-Kutta at a fixed
   * step, its knots kept with their derivatives and read between them by cubic
   * Hermite interpolation.
   *
   * The step count is `ceil((t1 - t0) / h)`, the last step shortened to land on
   * `t1` exactly. A state may carry an orientation block, a unit quaternion
   * advanced on the exponential map by the body-frame angular velocity `f`
   * returns, by the fourth-order Runge-Kutta-Munthe-Kaas method: each stage
   * turns the step's start orientation by a rotation vector built from the
   * earlier stages, each stage's body rate is carried to that vector's
   * derivative by the inverse differential of the exponential, and the step
   * turns the start by the stages' weighted vector, renormalised at each knot.
   * Between knots the vector is the cubic Hermite of the two knots' values and
   * derivatives, exact at knots and C1 between; the orientation is the start
   * knot turned by the cubic Hermite of the rotation vector to the end knot,
   * matching both knots' body rates, so a rate read between knots is the
   * motion's and not the step's mean. Reads outside `[t0, t1]` hold the nearer
   * end.
   *
   * Given a `tolerance`, Dormand-Prince 5(4) controls its existing endpoint RMS
   * estimate. Its default continuous extension is quartic; orientation slopes
   * at both ends use the exact right exponential Jacobian. An explicit
   * `rotationDefect` additionally builds the paired quintic continuous
   * extensions of Enright and Hayes and checks their actual body angular
   * velocities in the caller's physical units. The maximum of the existing RMS
   * and physical estimate controls the same step controller. These sampled
   * estimates are not continuous or global-error certificates for an arbitrary
   * pure callback.
   *
   * The output depends on the numeric inputs, pure `f` and optional pure defect
   * callback, never on playback times or order. The default fixed step is a
   * sixtieth of a second; a stiff RHS needs a smaller fixed step or adaptive
   * control. Optional orientation-only playback reads the same solved
   * quaternion without vector interpolation or vector copying, and still
   * returns a fresh quaternion. The caller supplies finite numeric state and
   * rate components. This wrapper checks vector lengths and the presence of an
   * angular rate for an oriented state; it does not validate the components of
   * x0, dx or w for finiteness.
   *
   * @param props The right-hand side, the start state, the interval and the
   *   step.
   * @returns The trajectory.
   * @throws {Error} When interval, step, tolerance, partition, failure scope or
   *   defect-mode combination is invalid, a fixed step's count over the
   *   interval is not a safe integer, the state is empty, required rate shape
   *   is missing, a defect is negative, adaptive refinement reaches time
   *   resolution, or adaptive stepping needs more than DOPRI5's default maximum
   *   of 100000 step attempts. Errors from the pure physical model propagate
   *   unchanged.
   */
  export function integrateMotionTrajectory(
    props: IAutoMovieIntegrateMotionTrajectory.IProps,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    const h: number = props.h ?? INTEGRATION_STEP;
    const { start: t0, end: t1 } = props;
    if (t1 <= t0)
      throw new Error(
        `integrateMotionTrajectory: the interval ${t0} to ${t1} is not forward`,
      );
    if (h <= 0)
      throw new Error(
        `integrateMotionTrajectory: the step ${h} is not positive`,
      );
    const n: number = props.x0.length;
    const oriented: boolean = props.q0 !== undefined;
    if (
      props.rotationDefect !== undefined &&
      (!oriented || props.tolerance === undefined)
    )
      throw new Error(
        "Continuous rotation-defect control requires an orientation and adaptive tolerance",
      );
    if (n === 0 && !oriented)
      throw new Error("integrateMotionTrajectory: the state is empty");
    const rate: IAutoMovieIntegrateMotionTrajectory.IProps["f"] = (
      t: number,
      x: readonly number[],
      q: IAutoMovieQuaternion | null,
    ): IAutoMovieIntegrateMotionTrajectory.IRate => {
      const r: IAutoMovieIntegrateMotionTrajectory.IRate = props.f(t, x, q);
      if (r.dx.length !== n)
        throw new Error(
          `integrateMotionTrajectory: f returned ${r.dx.length} rates for ${n} states`,
        );
      if (oriented && r.w === undefined)
        throw new Error(
          "integrateMotionTrajectory: f returned no angular velocity for the orientation",
        );
      return r;
    };
    if (props.tolerance !== undefined) {
      const { relative, absolute } = props.tolerance;
      if (relative < 0 || absolute < 0 || relative + absolute <= 0)
        throw new Error(
          `integrateMotionTrajectory: the tolerance ${relative} relative and ${absolute} absolute is not non-negative and non-zero`,
        );
      const blocks: readonly number[] | undefined = props.tolerance.blocks;
      if (blocks !== undefined) {
        let dimensions: number = 0;
        let valid: boolean = true;
        for (const width of blocks) {
          if (width <= 0) {
            valid = false;
            break;
          }
          dimensions += width;
        }
        if (!valid || dimensions !== n)
          throw new Error(
            "integrateMotionTrajectory: error blocks must be positive integers partitioning the vector state",
          );
      }
      return MotionTrajectoryStepper.prepareDormandPrince(props, rate, h);
    }
    function add(x: number[], k: readonly number[], s: number): number[] {
      return x.length === 0
        ? x
        : x.map((v: number, i: number): number => v + s * k[i]!);
    }

    // Only retained knot derivatives need an owned snapshot. Copy numeric
    // indices rather than iterating an externally supplied derivative array.
    const retained: IAutoMovieIntegrateMotionTrajectory.IProps["f"] = (
      t: number,
      x: readonly number[],
      q: IAutoMovieQuaternion | null,
    ): IAutoMovieIntegrateMotionTrajectory.IRate => {
      const r: IAutoMovieIntegrateMotionTrajectory.IRate = rate(t, x, q);
      let dx: readonly number[] = x;
      if (n !== 0) {
        const values: number[] = [];
        for (let i: number = 0; i < n; i++) values.push(r.dx[i]!);
        dx = values;
      }
      const w: IAutoMovieVector3 | undefined = oriented ? r.w : undefined;
      return {
        dx,
        w: w === undefined ? undefined : { x: w.x, y: w.y, z: w.z },
      };
    };

    // Step to t1, the last step shortened to land on it exactly; each knot keeps its derivative.
    const steps: number = Math.ceil((t1 - t0) / h);

    // A step so fine that the count passes 2^53 (Infinity for a subnormal
    // step over a whole second) leaves a grid no index counts exactly.
    if (steps > Number.MAX_SAFE_INTEGER)
      throw new Error(
        `integrateMotionTrajectory: the step ${h} makes a count of ${steps} steps over the interval, which is not a safe-integer count`,
      );
    const times: number[] = [t0];
    const xs: number[][] = [[...props.x0]];
    const qs: (IAutoMovieQuaternion | null)[] = [
      oriented ? AutoMovieEngineQuaternion.normalize(props.q0!) : null,
    ];
    const ks: IAutoMovieIntegrateMotionTrajectory.IRate[] = [
      retained(t0, xs[0]!, qs[0]!),
    ];
    // Events end the trajectory where they cross (vector states only).
    const events: readonly IAutoMovieIntegrateMotionTrajectory.IEvent[] =
      oriented ? [] : (props.events ?? []);
    let signs: number[] = events.map(
      (e: IAutoMovieIntegrateMotionTrajectory.IEvent): number =>
        e.g(t0, xs[0]!),
    );
    let end: number = t1;
    let stopped: number | undefined;
    for (let s: number = 0; s < steps; s++) {
      const t: number = times[s]!;
      const next: number = s === steps - 1 ? t1 : t0 + (s + 1) * h;
      const dt: number = next - t;
      const x: number[] = xs[s]!;
      const q: IAutoMovieQuaternion | null = qs[s]!;

      // Runge-Kutta-Munthe-Kaas: each stage's orientation is the step's start
      // turned by a rotation vector, and the stage's body rate is carried back
      // to that vector's derivative by the inverse differential of the
      // exponential, so the orientation keeps the method's fourth order.
      const k1: IAutoMovieIntegrateMotionTrajectory.IRate = ks[s]!;
      const u1: IAutoMovieVector3 | undefined = k1.w;
      const v2: IAutoMovieVector3 | undefined = oriented
        ? MotionTrajectoryRotation.scaled(u1, dt / 2)
        : undefined;
      const k2: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
        t + dt / 2,
        add(x, k1.dx, dt / 2),
        oriented ? MotionTrajectoryRotation.turn(q, v2) : null,
      );
      const u2: IAutoMovieVector3 | undefined = oriented
        ? MotionTrajectoryRotation.dexpinv(v2, k2.w)
        : undefined;
      const v3: IAutoMovieVector3 | undefined = oriented
        ? MotionTrajectoryRotation.scaled(u2, dt / 2)
        : undefined;
      const k3: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
        t + dt / 2,
        add(x, k2.dx, dt / 2),
        oriented ? MotionTrajectoryRotation.turn(q, v3) : null,
      );
      const u3: IAutoMovieVector3 | undefined = oriented
        ? MotionTrajectoryRotation.dexpinv(v3, k3.w)
        : undefined;
      const v4: IAutoMovieVector3 | undefined = oriented
        ? MotionTrajectoryRotation.scaled(u3, dt)
        : undefined;
      const k4: IAutoMovieIntegrateMotionTrajectory.IRate = rate(
        t + dt,
        add(x, k3.dx, dt),
        oriented ? MotionTrajectoryRotation.turn(q, v4) : null,
      );
      const u4: IAutoMovieVector3 | undefined = oriented
        ? MotionTrajectoryRotation.dexpinv(v4, k4.w)
        : undefined;
      const xn: number[] =
        n === 0
          ? x
          : x.map(
              (v: number, i: number): number =>
                v +
                (dt / 6) *
                  (k1.dx[i]! + 2 * k2.dx[i]! + 2 * k3.dx[i]! + k4.dx[i]!),
            );
      const step: IAutoMovieVector3 | undefined =
        q === null
          ? undefined
          : {
              x: (dt / 6) * (u1!.x + 2 * u2!.x + 2 * u3!.x + u4!.x),
              y: (dt / 6) * (u1!.y + 2 * u2!.y + 2 * u3!.y + u4!.y),
              z: (dt / 6) * (u1!.z + 2 * u2!.z + 2 * u3!.z + u4!.z),
            };
      const qn: IAutoMovieQuaternion | null =
        q === null
          ? null
          : AutoMovieEngineQuaternion.normalize(
              MotionTrajectoryRotation.turn(q, step)!,
            );
      const kn: IAutoMovieIntegrateMotionTrajectory.IRate = retained(
        next,
        xn,
        qn,
      );

      // The first event that crosses in its direction within this step ends
      // the trajectory at its root on the step's cubic Hermite, the knots'
      // own dense output (SciPy `solve_ivp` `solve_event_equation`; Hairer,
      // Nørsett and Wanner II.6).
      if (events.length !== 0) {
        const hermite = (at: number): number[] => {
          const u: number = (at - t) / dt;
          const u2: number = u * u;
          const u3: number = u2 * u;
          return x.map(
            (v: number, i: number): number =>
              (2 * u3 - 3 * u2 + 1) * v +
              (u3 - 2 * u2 + u) * dt * k1.dx[i]! +
              (-2 * u3 + 3 * u2) * xn[i]! +
              (u3 - u2) * dt * kn.dx[i]!,
          );
        };
        const after: number[] = events.map(
          (e: IAutoMovieIntegrateMotionTrajectory.IEvent): number =>
            e.g(next, xn),
        );
        let first: number = Infinity;
        for (const [k, e] of events.entries()) {
          const before: number = signs[k]!;
          const now: number = after[k]!;
          const rising: boolean = before < 0 && now >= 0;
          const falling: boolean = before > 0 && now <= 0;
          const counted: boolean =
            e.direction === "rising"
              ? rising
              : e.direction === "falling"
                ? falling
                : rising || falling;
          if (!counted) continue;
          const root: number =
            now === 0
              ? next
              : AutoMovieEngineMath.bracketedRoot(
                  (at: number): number => e.g(at, hermite(at)),
                  t,
                  next,
                  dt * 2 ** -40,
                );
          if (root < first) {
            first = root;
            stopped = k;
          }
        }
        signs = after;
        if (stopped !== undefined) {
          end = first;
          const xe: number[] = first === next ? xn : hermite(first);
          times.push(first);
          xs.push(xe);
          qs.push(null);
          ks.push(first === next ? kn : retained(first, xe, null));
          break;
        }
      }
      times.push(next);
      xs.push(xn);
      qs.push(qn);
      ks.push(kn);
    }

    const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      MotionTrajectoryRead.prepareFixed({
        t0,
        t1: end,
        h,
        times,
        xs,
        qs,
        ks,
        oriented,
      });
    return stopped === undefined ? trajectory : { ...trajectory, stopped };
  }

  /** Return the default fixed integration step in seconds. */
  export function integrateMotionTrajectoryStep(): number {
    return INTEGRATION_STEP;
  }

  /** The actual fixed Hermite knot data retained by an integrated trajectory. */
  export type IInterval = IAutoMovieMotionTrajectoryInterval;

  /**
   * Bake an admitted in-place gait along an authored world XZ polyline.
   *
   * Supply a finite positive speed in m/s and gait duration in seconds. The
   * corner blend width is a finite nonnegative distance in metres. It defaults
   * to 0.5 m, and zero disables blending. Ground supplies Y independently of
   * waypoint height. Whole gait cycles determine the exact-arrival duration.
   * Facing follows the tangent through the shortest turn and carries the gait's
   * local root offsets with it.
   *
   * Throws for invalid timing, an unrepresentable baked duration, or a path
   * without a usable stretch between adjacent waypoints.
   */
  export function followPathMotion(
    props: IAutoMovieFollowPathMotion.IProps,
  ): IAutoMoviePathLocomotion {
    const turnWindow: number = props.turnWindow ?? DEFAULT_TURN_WINDOW;
    if (props.speed <= 0) throw new Error("path speed must be positive");
    if (props.gait.duration <= 0)
      throw new Error("path gait duration must be positive");
    if (turnWindow < 0)
      throw new Error("path turn window must be non-negative");

    const segments: ISegment[] = buildSegments(props.waypoints);
    const last: ISegment = segments[segments.length - 1]!;
    const length: number = last.from + last.length;
    const cycles: number = Math.max(
      1,
      Math.round(length / (props.speed * props.gait.duration)),
    );
    const duration: number = cycles * props.gait.duration;
    if (duration <= 0) throw new Error("path duration must be positive");
    // Detects arithmetic overflow of the baked cycle count, not an invalid input.
    if (duration === Infinity)
      throw new Error("path duration overflows binary64");
    const speed: number = length / duration;
    const locate: (s: number) => number = prepareSegmentIndex(segments);
    const yaws: readonly ((s: number) => number)[] = prepareYaws(
      segments,
      cornerHalfWindows(segments, turnWindow),
    );
    const groundHeight: (x: number, z: number) => number = prepareGroundHeight(
      props.ground,
    );
    const yawRotation: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(WORLD_UP);

    const keyframes: IAutoMovieKeyframe[] = [];
    const frames: IAutoMoviePathFrame[] = [];
    for (let c: number = 0; c < cycles; ++c)
      for (const k of props.gait.keyframes) {
        // drop the duplicate seam keyframe (a later cycle's time:0) so times stay
        // strictly increasing: the prior cycle's final frame covers the pose,
        // but the seam carries the incoming cycle's first-segment easing (#1012)
        if (c > 0 && k.time === 0) {
          const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
          keyframes[keyframes.length - 1] = {
            ...seam,
            easing: k.easing,
            bezier: k.bezier,
          };
          continue;
        }
        const time: number = c * props.gait.duration + k.time;
        const s: number = Math.min(length, speed * time);
        const index: number = locate(s);
        const seg: ISegment = segments[index]!;
        const x: number = seg.x + seg.dirX * (s - seg.from);
        const z: number = seg.z + seg.dirZ * (s - seg.from);
        const y: number = groundHeight(x, z);
        const yawDeg: number = yaws[index]!(s);
        const facing: IAutoMovieQuaternion = yawRotation(yawDeg);
        const baseRoot: IAutoMovieKeyframe["pose"]["root"] = k.pose.root;
        frames.push({
          time,
          position: { x, y, z },
          yawDeg,
          tangent: {
            x: Math.sin(yawDeg * DEG2RAD),
            y: 0,
            z: Math.cos(yawDeg * DEG2RAD),
          },
        });
        // The gait's own root (a bob or sway) is model-frame data; rotate it by
        // the path facing before adding the world path position (#1012).
        const baseTranslation: IAutoMovieVector3 | undefined =
          baseRoot === null
            ? undefined
            : AutoMovieEngineQuaternion.rotateVector(
                facing,
                baseRoot.translation,
              );
        keyframes.push({
          ...k,
          time,
          pose: {
            ...k.pose,
            root: {
              translation: {
                x: (baseTranslation?.x ?? 0) + x,
                y: (baseTranslation?.y ?? 0) + y,
                z: (baseTranslation?.z ?? 0) + z,
              },
              rotation: AutoMovieEngineQuaternion.multiply(
                facing,
                baseRoot?.rotation ?? IDENTITY_ROT,
              ),
              scale: baseRoot?.scale ?? { ...IDENTITY_SCALE },
            },
          },
        });
      }

    return {
      motion: {
        id: props.id,
        skeleton: props.gait.skeleton,
        duration,
        loop: "none",
        keyframes,
        // The path bake repeats the gait cycle continuously (phase never resets
        // across corners), so the composite's stride clock is the gait's own.
        gaitCycle: props.gait.gaitCycle ?? {
          period: props.gait.duration,
          phaseAt: 0,
        },
      },
      frames,
      length,
      speed,
      cycles,
    };
  }

  /**
   * Multiply an admitted clip's seconds clock by a positive factor. Keyframe
   * times, duration and optional stride period/phase scale together; pose and
   * expression values are borrowed and unchanged.
   */
  export function timeScaleMotion(
    clip: IAutoMovieMotion,
    k: number,
  ): IAutoMovieMotion {
    return {
      ...clip,
      duration: clip.duration * k,
      keyframes: clip.keyframes.map(
        (
          kf: IAutoMovieKeyframe,
        ): {
          time: number;
          pose: IAutoMoviePose;
          expression: IAutoMovieExpression | null;
          easing: AutoMovieEasing;
          bezier: [number, number, number, number] | null;
        } => ({ ...kf, time: kf.time * k }),
      ),
      ...(clip.gaitCycle === null || clip.gaitCycle === undefined
        ? {}
        : {
            gaitCycle: {
              period: clip.gaitCycle.period * k,
              phaseAt: clip.gaitCycle.phaseAt * k,
            },
          }),
    };
  }

  /**
   * Repeat an admitted in-place clip a positive safe-integer number of cycles
   * and add velocity times global seconds to its root. Velocity uses the
   * receiving motion's metre frame, not necessarily the final staged world
   * frame; optional facing rotates base root translation and orientation.
   */
  export function travelMotion(
    id: string,
    base: IAutoMovieMotion,
    cycles: number,
    velocity: IAutoMovieVector3,
    facing?: IAutoMovieQuaternion,
  ): IAutoMovieMotion {
    if (cycles < 1) throw new Error("travel cycles must be a positive integer");
    const duration: number = cycles * base.duration;
    if (duration <= 0) throw new Error("travel duration must be positive");

    const keyframes: IAutoMovieKeyframe[] = [];
    for (let c: number = 0; c < cycles; ++c) {
      for (const k of base.keyframes) {
        // drop the duplicate seam keyframe (a later cycle's time:0) so times stay
        // strictly increasing, the prior cycle's final frame covers the pose,
        // but the seam must carry the INCOMING cycle's first-segment easing
        // (sampleMotion eases each segment from its starting keyframe, #1012)
        if (c > 0 && k.time === 0) {
          const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
          keyframes[keyframes.length - 1] = {
            ...seam,
            easing: k.easing,
            bezier: k.bezier,
          };
          continue;
        }
        const time: number = c * base.duration + k.time;
        if (
          keyframes.length > 0 &&
          time <= keyframes[keyframes.length - 1]!.time
        )
          throw new Error("travel keyframe times must advance");
        const baseRoot: IAutoMovieTransform | null = k.pose.root;
        // The base root (a bob or sway) lives in the model frame; under a
        // facing turn it must rotate with the body before the world travel is
        // added, or a lateral sway would stay world-axis-aligned (#1012).
        const baseTranslation: IAutoMovieVector3 | undefined =
          facing === undefined || baseRoot === null
            ? baseRoot?.translation
            : AutoMovieEngineQuaternion.rotateVector(
                facing,
                baseRoot.translation,
              );
        const translation: IAutoMovieVector3 = {
          x: (baseTranslation?.x ?? 0) + velocity.x * time,
          y: (baseTranslation?.y ?? 0) + velocity.y * time,
          z: (baseTranslation?.z ?? 0) + velocity.z * time,
        };
        keyframes.push({
          ...k,
          time,
          pose: {
            ...k.pose,
            root: {
              translation,
              rotation:
                facing === undefined
                  ? (baseRoot?.rotation ?? { ...IDENTITY_ROT })
                  : AutoMovieEngineQuaternion.multiply(
                      facing,
                      baseRoot?.rotation ?? IDENTITY_ROT,
                    ),
              scale: baseRoot?.scale ?? { ...IDENTITY_SCALE },
            },
          },
        });
      }
    }
    return {
      id,
      skeleton: base.skeleton,
      duration,
      loop: "none",
      keyframes,
      // Travel repeats the base cyclically, so the composite's stride clock is
      // the base's own: carry its cycle, or stamp one from the repeated base (a
      // hand-authored loop clip is still a cycle of its own duration).
      gaitCycle: base.gaitCycle ?? { period: base.duration, phaseAt: 0 },
    };
  }

  /**
   * Warp a motion's root so it arrives at a different place and heading by a
   * named instant, leaving the motion's own shape intact.
   *
   * Motion warping (Witkin and Popović, SIGGRAPH 1995) adds a smooth
   * displacement map to a clip so it meets new keyframe constraints. Here the
   * displacement (`translation`, metres, and `yaw`, degrees about +Y) is spread
   * over `[start, end]` seconds by the minimum-jerk profile, so the warp adds
   * no velocity or acceleration discontinuity at either end of the window;
   * before the window the root is the source's, after it the full displacement
   * holds. The yaw turns the root about +Y in the parent frame before the
   * translation is added.
   *
   * @param warp The displacement and its window.
   * @returns A reader of the warped root by the source root at `t` seconds.
   */
  export function prepareWarpRoot(
    warp: IAutoMovieWarpRoot.IWarp,
  ): (root: IAutoMovieTransform, t: number) => IAutoMovieTransform {
    if (warp.end <= warp.start)
      return (): never => {
        throw new Error("A root warp window moves forward");
      };
    const weightAt: (t: number) => number =
      AutoMovieEngineMotionWarp.prepareShare(warp.start, warp.end);
    const apply: (
      point: IAutoMovieVector3,
      weight: number,
    ) => IAutoMovieVector3 = AutoMovieEngineMotionWarp.prepareApply(warp);
    const rotate: (
      rotation: IAutoMovieQuaternion,
      weight: number,
    ) => IAutoMovieQuaternion = AutoMovieEngineMotionWarp.prepareRotate(warp);
    return (root: IAutoMovieTransform, t: number): IAutoMovieTransform => {
      const weight: number = weightAt(t);
      return {
        translation: apply(root.translation, weight),
        rotation: rotate(root.rotation, weight),
        scale: root.scale,
      };
    };
  }

  /**
   * Carry an admitted gait over a positive metre distance in a nonzero
   * direction at a requested positive speed. Whole cycles determine duration; a
   * trip shorter than half a nominal stride compresses one cycle, and optional
   * faceTravel aligns model +Z with the horizontal heading.
   */
  export function locomoteMotion(
    id: string,
    gait: IAutoMovieMotion,
    distance: number,
    speed: number,
    direction: IAutoMovieVector3,
    faceTravel: boolean = false,
  ): IAutoMovieMotion {
    if (distance <= 0) throw new Error("locomote distance must be positive");
    if (speed <= 0) throw new Error("locomote speed must be positive");
    if (gait.duration <= 0)
      throw new Error("locomote gait duration must be positive");
    const directionLength: number = AutoMovieEngineVector3.length(direction);
    if (directionLength === 0)
      throw new Error("locomote direction must be non-zero");

    const quantized: number = distance / (speed * gait.duration);
    const cycles: number = Math.max(1, Math.round(quantized));
    // Whole-cycle quantization bounds the effective speed at ½×nominal
    // everywhere EXCEPT the min-1-cycle clamp, where a shrinking distance made
    // slow-motion unbounded: a 0.1 m walk over a full 1 s cycle skated at
    // 0.1 m/s with full-rate leg swing (#1065). Hold the same ½ floor there by
    // COMPRESSING the single cycle (a quick, short step): the whole cycle
    // still plays, so loop continuity and exact arrival are untouched.
    const base: IAutoMovieMotion =
      quantized < 0.5
        ? AutoMovieEngineMotionTrajectory.timeScaleMotion(gait, quantized / 0.5)
        : gait;
    const heading: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      direction,
      1 / directionLength,
    );
    // Whole cycles quantize the clip length; snap the baked velocity so the
    // clip arrives at exactly `distance` (followPathMotion's policy). Baking
    // the requested speed verbatim would travel speed×cycles×duration and miss
    // the destination by up to half a stride.
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      heading,
      distance / (cycles * base.duration),
    );
    const facing: IAutoMovieQuaternion | undefined = faceTravel
      ? AutoMovieEngineQuaternion.prepareAxisAngle(WORLD_UP)(
          (Math.atan2(heading.x, heading.z) * 180) / Math.PI,
        )
      : undefined;
    return AutoMovieEngineMotionTrajectory.travelMotion(
      id,
      base,
      cycles,
      velocity,
      facing,
    );
  }

  /**
   * Classify an admitted root displacement in metres into no travel,
   * vertical-only travel or ground-plan travel using the shared locomotion
   * epsilon.
   */
  export function classifyLocomoteGroundDisplacement(
    displacement: IAutoMovieVector3,
  ): IAutoMovieClassifyLocomoteGroundDisplacement.IResult {
    const groundDistance: number = Math.hypot(displacement.x, displacement.z);
    const travelDistance: number = Math.hypot(
      displacement.x,
      displacement.y,
      displacement.z,
    );
    const alreadyThere: boolean =
      travelDistance < AutoMovieEngineLocomoteGroundEpsilon;
    return {
      groundDistance,
      travelDistance,
      alreadyThere,
      verticalOnly:
        alreadyThere === false &&
        groundDistance < AutoMovieEngineLocomoteGroundEpsilon,
    };
  }
}

/*
 * The phases that reach a new maximum and their endpoints: a hold repeats an
 * endpoint, and roundoff can make a nominally empty cruise end before its
 * acceleration phase.
 */
function reachingPhases(all: readonly number[]): IReaching {
  const ends: number[] = [];
  const phases: number[] = [];
  for (const [index, end] of all.entries()) {
    const previous: number | undefined = ends[ends.length - 1];
    if (Number.isNaN(end) || (previous !== undefined && end <= previous))
      continue;
    ends.push(end);
    phases.push(index);
  }
  return { ends, phases };
}

/*
 * Increasing endpoints and the phase that reaches each.
 */
interface IReaching {
  ends: readonly number[];
  phases: readonly number[];
}

/*
 * Distance and speed inside one phase at a second.
 */
interface IMoving {
  (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration">;
}

/*
 * A reader of the distance and speed inside a phase. Braking is read back from
 * where the phase ends: its speed there is `speed`, its rate minus
 * `acceleration`.
 */
function prepareMoving(phase: IAutoMovieSpeedProfile.IPhase): IMoving {
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
      const left: number = phase.end - t;
      return {
        distance: phase.to - (phase.speed * left + (rate * left * left) / 2),
        speed: phase.speed + rate * left,
      };
    };
  }
  return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
    const into: number = t - phase.start;
    return {
      distance:
        phase.from +
        phase.speed * into +
        (phase.acceleration * into * into) / 2,
      speed: phase.speed + phase.acceleration * into,
    };
  };
}

/*
 * A reader of the second a distance inside a phase is reached.
 */
function prepareArrival(
  phase: IAutoMovieSpeedProfile.IPhase,
): (distance: number) => number {
  if (phase.to === phase.from) return (): number => phase.start;
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    const twice: number = 2 * rate;
    const square: number = phase.speed * phase.speed;
    return phase.speed === 0
      ? (distance: number): number =>
          phase.end - Math.sqrt((2 * (phase.to - distance)) / rate)
      : (distance: number): number => {
          const left: number = phase.to - distance;
          return (
            phase.end -
            (2 * left) / (phase.speed + Math.sqrt(square + twice * left))
          );
        };
  }
  if (phase.acceleration === 0)
    return (distance: number): number =>
      phase.start + (distance - phase.from) / phase.speed;
  if (phase.speed === 0)
    return (distance: number): number =>
      phase.start +
      Math.sqrt((2 * (distance - phase.from)) / phase.acceleration);
  const square: number = phase.speed * phase.speed;
  const twice: number = 2 * phase.acceleration;
  return (distance: number): number => {
    const into: number = distance - phase.from;
    return (
      phase.start +
      (2 * into) /
        (phase.speed + Math.sqrt(Math.max(0, square + twice * into)))
    );
  };
}

/*
 * A superposed unit with its length, the square of it and its ratio reader.
 */
interface IPreparedUnit {
  displacement: IAutoMovieVector3;
  duration: number;
  square: number;
  ratio: (t: number) => number;
}

/*
 * A reader of a unit's ratio at a second, or of its refusal.
 */
function prepareUnitRatio({
  start,
  end,
}: IAutoMovieSuperposeMinimumJerk.IUnit): (t: number) => number {
  const duration: number = end - start;
  if (duration <= 0)
    return (): never => {
      throw new Error("A minimum-jerk unit's duration is positive");
    };
  return (t: number): number => (t - start) / duration;
}

/*
 * The default step, seconds: a sixtieth of a second, under which the
 * classical method's error stays far below a millimetre for the motions
 * planned (#3424).
 */
const INTEGRATION_STEP: number = 1 / 60;

const IDENTITY_ROT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const IDENTITY_SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

const WORLD_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };


const RAD2DEG: number = 180 / Math.PI;

const DEG2RAD: number = Math.PI / 180;

const MIN_SEGMENT: number = 1e-9;

const DEFAULT_TURN_WINDOW: number = 0.5;

/*
 * One straight XZ stretch of the polyline, arc-length addressed.
 */
interface ISegment {
  /*
   * Start of the stretch on the ground plan.
   */
  x: number;
  z: number;

  /*
   * Unit XZ direction.
   */
  dirX: number;
  dirZ: number;

  /*
   * Facing of this stretch, degrees about +Y.
   */
  yawDeg: number;

  /*
   * Stretch length, meters.
   */
  length: number;

  /*
   * Cumulative arc length at the stretch start.
   */
  from: number;
}

/*
 * Validate the waypoints and cut them into arc-length-addressed stretches.
 */
function buildSegments(waypoints: readonly IAutoMovieVector3[]): ISegment[] {
  if (waypoints.length < 2)
    throw new Error("path needs at least two waypoints");
  const segments: ISegment[] = [];
  let from: number = 0;
  for (let i: number = 0; i + 1 < waypoints.length; ++i) {
    const dx: number = waypoints[i + 1]!.x - waypoints[i]!.x;
    const dz: number = waypoints[i + 1]!.z - waypoints[i]!.z;
    const stretch: number = Math.hypot(dx, dz);
    if (stretch <= MIN_SEGMENT)
      throw new Error(`path waypoints ${i} and ${i + 1} coincide in XZ`);
    const end: number = from + stretch;
    if (end <= from)
      throw new Error(`path stretch ${i} must advance the arc length`);
    segments.push({
      x: waypoints[i]!.x,
      z: waypoints[i]!.z,
      dirX: dx / stretch,
      dirZ: dz / stretch,
      yawDeg: Math.atan2(dx, dz) * RAD2DEG,
      length: stretch,
      from,
    });
    from = end;
  }
  return segments;
}

/*
 * Half-width of the yaw blend at each corner (indexed by the segment the corner
 * starts): capped so adjacent corners' windows never overlap past a stretch
 * midpoint. Index 0 (the path start) has no corner.
 */
function cornerHalfWindows(
  segments: readonly ISegment[],
  turnWindow: number,
): number[] {
  const halves: number[] = [0];
  for (let i: number = 1; i < segments.length; ++i)
    halves.push(
      Math.min(
        turnWindow / 2,
        segments[i - 1]!.length / 2,
        segments[i]!.length / 2,
      ),
    );
  return halves;
}

/*
 * A reader of the stretch containing arc length `s`; boundaries go to the
 * earlier one.
 */
function prepareSegmentIndex(
  segments: readonly ISegment[],
): (s: number) => number {
  const last: ISegment = segments[segments.length - 1]!;
  const length: number = last.from + last.length;
  const locate: (s: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      segments.length + 1,
      (index: number): number =>
        index === 0
          ? 0
          : segments[index - 1]!.from + segments[index - 1]!.length,
      "previous",
    );
  return (s: number): number =>
    s <= 0 ? 0 : s >= length ? segments.length - 1 : locate(s);
}

/*
 * Each stretch's reader of the facing at arc length `s`, linearly blended inside
 * a corner window.
 */
function prepareYaws(
  segments: readonly ISegment[],
  halfWindows: readonly number[],
): readonly ((s: number) => number)[] {
  const corners: readonly (ICorner | undefined)[] = segments.map(
    (seg: ISegment, k: number): ICorner | undefined => {
      const half: number = halfWindows[k]!;
      if (k === 0 || !(half > 0)) return undefined;
      const before: ISegment = segments[k - 1]!;
      return {
        half,
        blend: prepareBlendYaw(before.yawDeg, seg.yawDeg),
      };
    },
  );
  return segments.map(
    (seg: ISegment, k: number): ((s: number) => number) => {
      const entry: ICorner | undefined = corners[k];
      const exit: ICorner | undefined = corners[k + 1];
      const end: number = seg.from + seg.length;
      return (s: number): number =>
        exit !== undefined && s >= end - exit.half
          ? exit.blend((s - (end - exit.half)) / (2 * exit.half))
          : entry !== undefined && s < seg.from + entry.half
            ? entry.blend((s - (seg.from - entry.half)) / (2 * entry.half))
            : seg.yawDeg;
    },
  );
}

/*
 * A corner's half window and its facing by the window's ratio.
 */
interface ICorner {
  half: number;
  blend: (u: number) => number;
}

/*
 * Blend from `a` toward `b` (degrees) along the shortest angular arc.
 */
function prepareBlendYaw(a: number, b: number): (u: number) => number {
  const arc: number = ((((b - a) % 360) + 540) % 360) - 180;
  return (u: number): number => a + arc * u;
}

/*
 * A reader of the ground height at a plan point: scalar plane, callback, or
 * flat 0.
 */
function prepareGroundHeight(
  ground: AutoMoviePathGround | undefined,
): (x: number, z: number) => number {
  if (ground === undefined) return (): number => 0;
  if (typeof ground === "number") return (): number => ground;
  return ground;
}
