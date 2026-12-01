import {
  type AutoMovieEasing,
  type AutoMovieMotionSampleSide,
  type IAutoMovieInertializeOffset,
  type IAutoMovieMinimumJerk,
  type IAutoMovieMotion,
  type IAutoMovieMotionSample,
  type IAutoMoviePose,
  type IAutoMoviePoseJointCodec,
  type IAutoMoviePoseLayer,
  type IAutoMoviePoseRig,
  type IAutoMoviePoseState,
  type IAutoMovieQuaternion,
  type IAutoMovieRandom,
  type IAutoMovieTransform,
  type IAutoMovieVector3,
  type IAutoMovieMotionFrameSample,
  type IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  blendPosesMotionSampling,
} from "../perform/internal/blendPosesMotionSampling";
import {
  mergePosesMotionSampling,
} from "../perform/internal/mergePosesMotionSampling";
import {
  carriedAccelerationPeakMotionSampling,
} from "./internal/carriedAccelerationPeakMotionSampling";
import {
  carriedRatePeakMotionSampling,
} from "./internal/carriedRatePeakMotionSampling";
import {
  cubicBezierEasingMotionSampling,
} from "./internal/cubicBezierEasingMotionSampling";
import {
  inertializePoseMotionSampling,
} from "./internal/inertializePoseMotionSampling";
import {
  minimumJerkMotionSampling,
} from "./internal/minimumJerkMotionSampling";
import {
  prepareInertialTransformMotionSampling,
} from "./internal/prepareInertialTransformMotionSampling";
import {
  sampleMotionMotionSampling,
} from "./internal/sampleMotionMotionSampling";
import {
  samplePoseVelocityMotionSampling,
} from "./internal/samplePoseVelocityMotionSampling";
import { pendingKernel } from "../internal/pendingKernel";
import { carriedClockShare } from "./internal/carriedClockShare";
import { SeededSmoothNoiseInternal } from "./internal/SeededSmoothNoiseInternal";

/** Public operations for Auto Movie Engine Motion Sampling. */
export namespace AutoMovieEngineMotionSampling {
  /**
   * The quintic displacement per unit initial velocity, carried into a path
   * that starts at rest. The value and its first derivative vanish at the cut
   * and at the end; the initial slope is one.
   */
  export function carriedRate(duration: number, elapsed: number): number {
    const u: number = carriedClockShare(duration, elapsed, "rate");
    const u3: number = u * u * u;
    return duration * (u - 6 * u3 + 8 * u3 * u - 3 * u3 * u * u);
  }

  /** The peak of {@link carriedRate}, in durations. */
  export function carriedRatePeak(): number {
    return carriedRatePeakMotionSampling;
  }

  /** The quintic displacement per unit initial acceleration, carried into rest. */
  export function carriedAcceleration(
    duration: number,
    elapsed: number,
  ): number {
    const u: number = carriedClockShare(duration, elapsed, "acceleration");
    const rest: number = 1 - u;
    return (duration * duration * u * u * rest * rest * rest) / 2;
  }

  /** The peak of {@link carriedAcceleration}, in squared durations. */
  export function carriedAccelerationPeak(): number {
    return carriedAccelerationPeakMotionSampling;
  }

  /**
   * Read deterministic seeded smooth variation over one fixed action window. It
   * vanishes with its first two derivatives at both endpoints.
   */
  export function seededSmoothNoise(
    random: IAutoMovieRandom,
    u: number,
    duration: number,
    maxFrequency: number,
    terms: number = 4,
  ): number {
    SeededSmoothNoiseInternal.admit(duration, maxFrequency, terms);
    if (u <= 0 || u >= 1) return 0;
    let sum: number = 0;
    for (let k: number = 0; k < terms; k++) {
      const frequency: number = maxFrequency * (0.3 + 0.7 * random.float(2 * k));
      const phase: number = 2 * Math.PI * random.float(2 * k + 1);
      sum += SeededSmoothNoiseInternal.oscillation(
        2 * Math.PI * frequency,
        phase,
        u,
        duration,
      );
    }
    return SeededSmoothNoiseInternal.windowed(sum, u, Math.sqrt(terms));
  }

  /** Prepare a repeated seeded smooth-noise read over fixed window parameters. */
  export function seededSmoothNoisePrepare(
    random: IAutoMovieRandom,
    duration: number,
    maxFrequency: number,
    terms: number = 4,
  ): (u: number) => number {
    let admitted: boolean = false;
    let spectrum: SeededSmoothNoiseInternal.ISpectrum | undefined;
    return (u: number): number => {
      if (!admitted) {
        SeededSmoothNoiseInternal.admit(duration, maxFrequency, terms);
        admitted = true;
      }
      if (u <= 0 || u >= 1) return 0;
      if (spectrum === undefined) {
        const rates: number[] = [];
        const phases: number[] = [];
        for (let k: number = 0; k < terms; ++k) {
          const frequency: number =
            maxFrequency * (0.3 + 0.7 * random.float(2 * k));
          rates.push(2 * Math.PI * frequency);
          phases.push(2 * Math.PI * random.float(2 * k + 1));
        }
        spectrum = { rates, phases, normalizer: Math.sqrt(terms) };
      }
      let sum: number = 0;
      for (let k: number = 0; k < terms; ++k)
        sum += SeededSmoothNoiseInternal.oscillation(
          spectrum.rates[k]!,
          spectrum.phases[k]!,
          u,
          duration,
        );
      return SeededSmoothNoiseInternal.windowed(sum, u, spectrum.normalizer);
    };
  }

  /**
   * Read the pose and its rates from a pure seconds-to-pose function, using a
   * symmetric or one-sided second-order difference. The caller owns the input
   * function, rig and optional same-rig codec.
   *
   * @param sample The pose as a pure function of seconds.
   * @param seconds The instant.
   * @param step The difference interval, seconds; 1 ms by default.
   * @param side Which side to read; both by default.
   * @param rig The rig used for joint angular rates.
   * @param continued Optional function that continues the instant's fitted
   *   pose.
   * @param prepared Optional same-rig codec or lazy getter.
   * @returns The pose at the instant and its velocity.
   */
  export function samplePoseVelocity(
    sample: (seconds: number) => IAutoMoviePose,
    seconds: number,
    step: number = 1e-3,
    side: AutoMovieMotionSampleSide = "both",
    rig?: IAutoMoviePoseRig,
    continued?: (seconds: number) => IAutoMoviePose,
    prepared?:
      | IAutoMoviePoseJointCodec.ICodec
      | (() => IAutoMoviePoseJointCodec.ICodec),
  ): IAutoMoviePoseState {
    return samplePoseVelocityMotionSampling.sample(
      sample,
      seconds,
      step,
      side,
      rig,
      continued,
      prepared,
    );
  }

  /**
   * Return the continued-fit tolerance in degrees for a difference step and
   * decay.
   */
  export function samplePoseVelocityTolerance(
    step: number,
    duration: number,
  ): number {
    return samplePoseVelocityMotionSampling.tolerance(step, duration);
  }

  /** Read the shorter-arc rotation vector of a unit quaternion. */
  export function samplePoseVelocityRotationVector(
    q: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    return samplePoseVelocityMotionSampling.rotationVector(q);
  }

  /**
   * Sample caller-admitted clinical motion at seconds using clamped or looping
   * clip time and the outgoing segment's easing. Ordered keyframes and valid
   * pose/easing data are validateMotion's premise. End samples shallowly share
   * frame data; interior samples interpolate joints, roots and expressions,
   * treating unauthored values as neutral.
   */
  export function sampleMotion(
    motion: IAutoMovieMotion,
    seconds: number,
  ): IAutoMovieMotionSample {
    return sampleMotionMotionSampling.sample(motion, seconds);
  }

  /**
   * Sample the clinical pose of admitted motion at clip-local seconds. This
   * uses the full sample's skeleton, joint order, easing and neutral values.
   * Endpoint pose wrappers borrow their key's joints and root.
   */
  export function samplePose(
    motion: IAutoMovieMotion,
    seconds: number,
  ): IAutoMoviePose {
    return sampleMotionMotionSampling.pose(motion, seconds);
  }

  /** Sample the root of an admitted motion, borrowing endpoint transforms. */
  export function sampleRoot(
    motion: IAutoMovieMotion,
    seconds: number,
  ): IAutoMovieTransform | null {
    return sampleMotionMotionSampling.root(motion, seconds);
  }

  /**
   * Evaluate a CSS-style cubic Bézier easing `[x1, y1, x2, y2]` at progress
   * `t`.
   *
   * Solves the parametric x(s) = t for the curve parameter `s` (Newton with a
   * bisection fallback), then returns y(s). Endpoints are fixed at (0,0)–(1,1).
   * The caller supplies CSS-legal x controls in [0,1], as validateMotion
   * requires; finite y controls may overshoot the output interval. Progress is
   * clamped to [0,1].
   */
  export function cubicBezierEasing(
    control: readonly [number, number, number, number],
    t: number,
  ): number {
    return cubicBezierEasingMotionSampling(control, t);
  }

  /**
   * The minimum-jerk normalized profile and its first two derivatives: the
   * share of a point-to-point movement completed at normalized time `u`.
   *
   * Flash and Hogan (1985, J. Neurosci. 5:1688) showed that unconstrained
   * point-to-point arm movements follow the trajectory minimizing integrated
   * squared jerk, which for rest-to-rest motion is the quintic `s(u) = 10 u^3 -
   * 15 u^4 + 6 u^5`: zero velocity and acceleration at both ends and a
   * bell-shaped speed profile peaking at `u = 0.5` with 1.875 times the mean
   * speed. Outside `[0, 1]` the profile holds its end value with zero
   * derivatives, so a sum of units can be evaluated at any time.
   *
   * Derivatives are with respect to `u`; divide the first by the duration and
   * the second by its square for seconds. share reads only the displacement
   * fraction and rate only the first derivative, with identical admission,
   * endpoint clipping and the selected polynomial arithmetic, without the
   * unused fields or a profile record. The position uses `s(u) = 1 - s(1 - u)`
   * above one half to keep the share in [0, 1] even at representable times
   * immediately before the endpoint.
   *
   * @param u Normalized time; outside [0, 1] the profile holds an end.
   * @returns The share `s`, its rate `ds` and its acceleration `dds`.
   */
  export function minimumJerk(u: number): IAutoMovieMinimumJerk.IProfile {
    return minimumJerkMotionSampling.profile(u);
  }

  /**
   * The same normalized displacement fraction s, without derivative work or a
   * profile record. A time outside [0,1] holds the corresponding endpoint.
   */
  export function minimumJerkShare(u: number): number {
    return minimumJerkMotionSampling.share(u);
  }

  /**
   * The minimum-jerk share's quadratic factor `10 - 15 u + 6 u^2`, so that
   * `s(u) = u^3 (10 - 15 u + 6 u^2)`.
   *
   * A caller that keeps the cube separate, as scale-aware or logarithmic
   * arithmetic does for tiny phases, reads the same polynomial as the share
   * without underflowing it. The factor falls from 10 at zero to 1 at one.
   *
   * @param phase Normalized time, inside [0, 1] for a point on the profile.
   * @returns The factor, between 1 and 10 on [0, 1].
   */
  export function minimumJerkRemainder(phase: number): number {
    return minimumJerkMotionSampling.remainder(phase);
  }

  /**
   * The first derivative ds with respect to normalized time, without the
   * displacement, second derivative or profile record. Times outside [0,1]
   * return literal zero.
   */
  export function minimumJerkRate(u: number): number {
    return minimumJerkMotionSampling.rate(u);
  }

  /**
   * The normalized time at which the profile has covered a share of its travel,
   * the inverse of `share`: 0 for a share of none or less, 1 for the whole
   * travel or more, and otherwise the time `share` reaches it at, by bisection
   * to 2^-48 of the unit, since the quintic is strictly increasing on [0, 1]
   * and has no closed-form inverse.
   */
  export function minimumJerkTime(travel: number): number {
    return minimumJerkMotionSampling.time(travel);
  }

  /**
   * Evaluate a normalized easing curve: maps a linear progress `t` in `[0, 1]`
   * between two keyframes to an eased progress in `[0, 1]`.
   *
   * Covers the named {@link AutoMovieEasing} curves. `cubicBezier` is handled
   * separately by {@link cubicBezierEasing} since it needs the keyframe's
   * control points; passing `"cubicBezier"` here falls back to linear.
   */
  export function ease(curve: AutoMovieEasing, t: number): number {
    const x: number = Math.min(1, Math.max(0, t));
    switch (curve) {
      case "linear":
        return x;
      case "easeIn":
        return x * x;
      case "easeOut":
        return 1 - (1 - x) * (1 - x);
      case "easeInOut":
        return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
      case "step":
        return x < 1 ? 0 : 1;
      case "cubicBezier":
        return x; // needs control points (see cubicBezierEasing)
    }
    throw new Error(`unknown easing curve "${String(curve)}"`);
  }

  /**
   * The decaying offset of one channel after a transition, by inertialization.
   *
   * Bollo (Inertialization: High-Performance Animation Transitions in Gears of
   * War, GDC 2018) replaces a cross-fade with an offset: at the cut the new
   * motion starts at once, and the difference between the old and the new value
   * (`x0`) and velocity (`v0`) decays to zero over `t1` seconds on a quintic
   * with zero value, velocity and acceleration at `t1`. Written about `s = t1 -
   * t`, that quintic is `x(t) = s^4 (b + c s)` with `b = (5 x0 + v0 t1) / t1^4`
   * and `c = -(4 x0 + v0 t1) / t1^5`: it starts at `x0` with slope `v0`, so the
   * displayed value and velocity are continuous at the cut, and it keeps the
   * sign of `x0` exactly when `b` does, that is when `t1 <= -5 x0 / v0` for a
   * velocity heading toward zero. Bollo's clamp shortens `t1` to that bound, so
   * the offset never overshoots; a velocity heading away needs no clamp. A zero
   * offset leaves the signed lobe `v0 s^4 t / t1^4`, which returns to zero
   * without crossing it.
   *
   * Unlike a critically damped spring, which only approaches zero, the quintic
   * ends at exactly zero at `t1`, so a transition has a finite, known end; it
   * is closed-form in the elapsed time, so any frame can be evaluated alone.
   *
   * The clamp buys its guarantee with acceleration: the quintic starts at `-(8
   * v0 t1 + 20 x0) / t1^2`, which at the clamped time is `4 v0^2 / (5 x0)`,
   * without bound as a channel is cut nearer the instant it passes its target.
   * A channel cut there stops within milliseconds, a step in velocity in all
   * but name. With `through` the clamp is not taken: the same quintic runs the
   * whole `duration`, so its starting acceleration stays within `(8 |v0|
   * duration + 20 |x0|) / duration^2`, and the offset passes through zero and
   * returns, by no more than the velocity in excess of `5 |x0| / duration`
   * times `256 duration / 3125`, the peak of the signed lobe. That is the
   * follow-through of a body that reaches a pose at speed.
   *
   * @param x0 Offset at the cut, any unit.
   * @param v0 Offset velocity at the cut, that unit per second.
   * @param duration Requested decay time `t1`, seconds; positive.
   * @param elapsed Seconds since the cut.
   * @param through Whether an offset heading to zero faster than the decay
   *   absorbs passes through it, bounded as above, instead of stopping short.
   * @returns The offset, its velocity and the decay time used.
   */
  export function inertializeOffset(
    x0: number,
    v0: number,
    duration: number,
    elapsed: number,
    through?: boolean,
  ): IAutoMovieInertializeOffset.IState {
    if (duration <= 0)
      throw new Error("Inertialization needs a positive duration");
    const t1: number =
      !through && x0 * v0 < 0 ? Math.min(duration, (-5 * x0) / v0) : duration;
    if (elapsed >= t1 || t1 <= 0)
      return { value: 0, velocity: 0, duration: Math.max(t1, 0) };
    const t: number = Math.max(0, elapsed);
    const s: number = t1 - t;
    const t14: number = t1 * t1 * t1 * t1;
    const b: number = (5 * x0 + v0 * t1) / t14;
    const c: number = -(4 * x0 + v0 * t1) / (t14 * t1);
    const s3: number = s * s * s;
    return {
      value: s3 * s * (b + c * s),
      velocity: -(4 * s3 * (b + c * s) + s3 * s * c),
      duration: t1,
    };
  }

  /**
   * Prepare a rigid frame to carry its motion into a new path at a cut.
   *
   * Capture the source's offset from the target and one-sided velocity
   * differences, then decay them by {@link inertializeOffset}. This is the rigid
   * counterpart of {@link inertializePose} when no clinical angles need
   * decoding. Evaluate the returned function at the elapsed second with the
   * target frame at that second. It reads no other times and copies the
   * target's scale.
   *
   * @param source The displayed frame one step before and exactly at the cut.
   * @param target The incoming frame at the cut and one step after it.
   * @param step Common difference step in seconds, positive.
   * @param duration Requested decay in seconds, positive.
   * @param through Whether to keep bounded follow-through for the full
   *   duration.
   * @returns A sampler of the offset applied to a live target frame.
   * @throws {RangeError} If the difference step or duration is not positive.
   */
  export function prepareInertialTransform(
    source: readonly [before: IAutoMovieTransform, cut: IAutoMovieTransform],
    target: readonly [cut: IAutoMovieTransform, after: IAutoMovieTransform],
    step: number,
    duration: number,
    through: boolean = false,
  ): (elapsed: number, frame: IAutoMovieTransform) => IAutoMovieTransform {
    return prepareInertialTransformMotionSampling(
      source,
      target,
      step,
      duration,
      through,
    );
  }

  /**
   * Prepare the angular carry into a new rotation without moving its origin.
   *
   * Read both motions in the same world or parent-local frame. The shorter
   * rotation-vector offset and one-sided rate difference decay on
   * {@link inertializeOffset}. The normalized result applies the offset before
   * the supplied live target rotation. Use {@link prepareInertialTransform} when
   * translation also carries.
   *
   * @param source Rotations one step before and exactly at the cut.
   * @param target Rotations at the cut and one step after it.
   * @param step Common difference step in seconds, positive.
   * @param duration Requested decay in seconds, positive.
   * @param through Whether to keep bounded follow-through for the full
   *   duration.
   * @returns A sampler of the offset applied to a live target rotation.
   * @throws {RangeError} If the difference step or duration is not positive.
   */
  export function prepareInertialRotation(
    source: readonly [before: IAutoMovieQuaternion, cut: IAutoMovieQuaternion],
    target: readonly [cut: IAutoMovieQuaternion, after: IAutoMovieQuaternion],
    step: number,
    duration: number,
    through: boolean = false,
  ): (elapsed: number, rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
    return prepareInertialTransformMotionSampling.rotation(
      source,
      target,
      step,
      duration,
      through,
    );
  }

  /**
   * Inertialize a transition between two poses: the target motion plays from
   * the cut, and the source's offset from it decays to zero.
   *
   * At the cut the displayed pose was the source; from then on it is the target
   * plus an offset. Every rotation's offset `q_s q_t^-1` (each joint's
   * articulation and the root's rotation) decays as its rotation vector, per
   * axis, with the angular velocity offset, by {@link inertializeOffset} (Bollo,
   * GDC 2018), and is applied before the target rotation; the root translation
   * decays per axis the same way. Each is therefore continuous in value and
   * velocity at the cut, reaches the target exactly at its own clamped decay
   * time and never overshoots it.
   *
   * A ball joint is blended as a rotation, never per clinical angle: its
   * `[flexion, abduction, twist]` is an Euler chart, and at the chart's gimbal
   * nearly equal rotations have far apart triples, whose per-angle blend swings
   * the bone through poses neither side holds. The blended rotation is lowered
   * to angles through the rig
   * ({@link AutoMovieEngineKinematics.poseJointCodec}), in the chart its range
   * of motion admits best. A joint with no offset left returns the target's own
   * angles untouched.
   *
   * A hinge or a two-axis joint (`IAutoMoviePoseJointCodec.ICodec.ball` false)
   * is blended per angle instead, each angle's offset decayed with its rate
   * offset: the rotations its angles span are a lower-dimensional set, and an
   * offset rotation applied to one of them leaves that set, which the lowering
   * would answer with motion on an axis the joint does not have. Its angles
   * have no gimbal inside their range, so the per-angle blend is the faithful
   * one.
   *
   * The result is a pure function of the elapsed time and the target pose at
   * that time, so a caller can evaluate it on any grid. Contact corrections
   * (foot planting, grips) belong after it: an inertialized planted foot would
   * slide in world space (Holden, Dead Blending, 2023).
   *
   * @param source The displayed pose and its velocity at the cut.
   * @param target The target's pose and velocity at the cut.
   * @param duration Requested decay time, seconds; positive.
   * @param through Whether an offset heading to its target faster than the
   *   decay absorbs passes through it and returns, as `inertializeOffset`
   *   bounds, instead of stopping short of it within milliseconds: the "never
   *   overshoots" above is then given up for a bounded acceleration at the
   *   cut.
   * @param rig The rig the joints' angles are read through, the one both
   *   states' `spins` were sampled with; the default basis with rest-relative
   *   angles when omitted.
   * @param prepared Optional same-rig codec or lazy getter shared with the
   *   actual source/target rate sampling; the concrete codec retains the
   *   existing offset lifetime.
   * @returns The displayed pose for an elapsed time and the target pose at it.
   */
  export function inertializePose(
    source: IAutoMoviePoseState,
    target: IAutoMoviePoseState,
    duration: number,
    through?: boolean,
    rig?: IAutoMoviePoseRig,
    prepared?:
      | IAutoMoviePoseJointCodec.ICodec
      | (() => IAutoMoviePoseJointCodec.ICodec),
  ): (elapsed: number, pose: IAutoMoviePose) => IAutoMoviePose {
    return inertializePoseMotionSampling(
      source,
      target,
      duration,
      through,
      rig,
      prepared,
    );
  }

  /**
   * Return the endpoint-inclusive seconds grid from zero to duration at a
   * positive Hz rate. The window sampler owns grid arithmetic and duplicate-end
   * removal; zero duration returns one instant.
   */
  export function sampleTimes(duration: number, sampleRate: number): number[] {
    return AutoMovieEngineMotionSampling.windowSampleTimes(0, duration, sampleRate);
  }

  /**
   * The smaller of two values with the corner where they cross rounded off, so
   * a quantity that follows whichever of two curves is lower changes over from
   * one to the other with a continuous rate.
   *
   * It is the quadratic polynomial smooth minimum: with `h = max(width - |a -
   * b|, 0) / width`, the result is `min(a, b) - h² width / 4`. It equals the
   * plain minimum wherever the two values differ by `width` or more, never
   * exceeds it, and falls below it by at most a quarter of the width, where the
   * two are equal. Its first derivative in either argument is continuous. The
   * larger of two values is the same rule negated: `-smoothMinimum(-a, -b,
   * width)`, which never falls below the plain maximum.
   *
   * @param a The first value.
   * @param b The second value.
   * @param width The difference under which the two blend, in their unit;
   *   positive.
   * @returns The rounded minimum.
   * @throws If the width is not positive.
   */
  export function smoothMinimum(a: number, b: number, width: number): number {
    if (width <= 0) throw new Error("A smooth minimum needs a positive width");
    const h: number = Math.max(width - Math.abs(a - b), 0) / width;
    return Math.min(a, b) - (h * h * width) / 4;
  }

  /**
   * Sample a finite ordered seconds window at a finite positive Hz rate,
   * retaining both endpoints and coalescing instants that round together. A
   * zero-width window returns one instant; the caller owns the new array.
   */
  export function windowSampleTimes(
    start: number,
    end: number,
    sampleRate: number,
  ): number[] {
    if (start === end) return [start];
    // An ordered window and a positive rate define the grid's domain.
    if (start > end || sampleRate <= 0)
      throw new RangeError("The sample window must fit an ordered seconds grid.");
    // Opposite finite ends can overflow their own difference; halving both
    // keeps the frame count representable.
    const span: number = end - start;
    const frames: number = Math.ceil(
      span < Infinity
        ? span * sampleRate
        : (end * 0.5 - start * 0.5) * sampleRate * 2,
    );
    // The 32-bit array length needs room for the start as well as every frame.
    if (frames >= 2 ** 32 - 1)
      throw new RangeError("The sample window must fit an ordered seconds grid.");

    const times: number[] = [start];
    let prior: number = start;
    for (let index: number = 1; index < frames; ++index) {
      const offset: number = index / sampleRate;
      const time: number =
        offset < Infinity
          ? start + offset
          : (start * 0.5 + (index * 0.5) / sampleRate) * 2;
      if (time >= end) break;
      if (time > prior) {
        times.push(time);
        prior = time;
      }
    }
    times.push(end);
    return times;
  }

  /**
   * Blend a nonempty list of admitted same-skeleton clinical poses by positive
   * weights per non-null axis. Bone order follows first appearance; root is the
   * last owning layer's value, else the last non-null root. The result does not
   * clamp ROM.
   */
  export function blendPoses(layers: IAutoMoviePoseLayer[]): IAutoMoviePose {
    return blendPosesMotionSampling(layers);
  }

  /**
   * Union a nonempty list of admitted same-skeleton poses by bone with later
   * joints winning. Bone order follows first appearance, root is the last
   * non-null value, and the first pose supplies skeleton identity. Returned
   * joint/root objects are borrowed.
   */
  export function mergePoses(poses: IAutoMoviePose[]): IAutoMoviePose {
    return mergePosesMotionSampling(poses);
  }

  /** A pose cut into a motion whose rate is unknown. */
  export interface IDeadBlend {
    /** The displayed pose and its velocity at the cut. */
    source: IAutoMoviePoseState;

    /** Seconds the incoming motion takes to fade in, positive. */
    duration: number;

    /** Seconds the outgoing velocity takes to halve, positive. */
    halflife: number;

    /** The rig the joints are read through; rest-relative when absent. */
    rig?: IAutoMoviePoseRig;
  }

  /** A frame cut into a motion whose rate is unknown. */
  export interface IDeadTransform {
    /** The displayed frame and its rates at the cut. */
    source: IAutoMovieMotionFrameSample;

    /** Seconds the incoming motion takes to fade in, positive. */
    duration: number;

    /** Seconds the outgoing velocity takes to halve, positive. */
    halflife: number;
  }

  /**
   * Smooths a cut into a motion whose rate at the cut is unknown.
   *
   * The outgoing pose runs on at a decaying rate while the incoming one fades
   * in, so pose and rate are continuous at the cut. Use it for an interruption.
   * Where the incoming rate is known use `inertializePose`. Apply plants and
   * grips after it. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows Holden 2023, "Dead Blending".
   *
   * @param props The outgoing state, the fade and the halflife.
   * @returns The pose for the seconds since the cut and the incoming pose then.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepareDeadBlend(
    props: IDeadBlend,
  ): (elapsed: number, pose: IAutoMoviePose) => IAutoMoviePose {
    return pendingKernel("AutoMovieEngineMotionSampling.prepareDeadBlend", [
      props,
    ]);
  }

  /**
   * Smooths one rigid frame's cut as `prepareDeadBlend` smooths a pose's.
   *
   * Use it for a prop or a root. Where the incoming rate is known use
   * `prepareInertialTransform`. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows Holden 2023, "Dead Blending".
   *
   * @param props The outgoing state, the fade and the halflife.
   * @returns The frame for the seconds since the cut and the incoming frame
   *   then, metres.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepareDeadTransform(
    props: IDeadTransform,
  ): (
    elapsed: number,
    frame: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform {
    return pendingKernel("AutoMovieEngineMotionSampling.prepareDeadTransform", [
      props,
    ]);
  }
}
